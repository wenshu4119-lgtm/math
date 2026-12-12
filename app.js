// 考点消灯｜自主提分规划与学习效果检测系统 (mrxu.uk)
// 核心前端交互逻辑：版权三道锁、入学建档向导、清爽三步走、红黄绿灯消灯闭环与精装报告输出
// 严禁在前端源码硬编码地区分数线或学科题型目录；所有受保护数据经由 /api/v1/* 验证访问码后加载。

(() => {
  'use strict';

  const STORAGE_KEY = 'mxu_workspace_state_v1';
  const SESSION_CODE_KEY = 'mxu_session_access_code';
  const SESSION_ROLE_KEY = 'mxu_session_role';
  const SESSION_CAN_ADMIN_KEY = 'mxu_session_can_admin';
  const WATERMARK_TEXT = '考点消灯｜自主提分规划与学习效果检测系统 · 原创教研';

  const DEFAULT_STATE = {
    studentId: '',
    role: 'student',
    wizardDone: false,
    wizardStep: 1,
    activeView: 'viewStep1',
    manualStage: 'junior',
    manualSubject: 'math',
    profile: {
      studentName: '新学员01',
      grade: '九年级（初三冲刺）',
      stage: 'junior',
      enrollmentCategory: 'graduation_sprint',
      sprintSubType: 'zhongkao',
      province: '湖北省',
      city: '武汉市',
      track: '物理类',
      targetSchoolName: '湖北省武昌实验中学',
      localMaxScore: 680,
      targetCutoffScore: 618,
      baselineScore: 530,
      artFormulaPreset: 'province_default',
      artCultureWeight: 0.5,
      artMajorWeight: 0.5,
      artMajorMax: 300,
      artMajorScore: 238,
      growthSubType: 'advance',
      advanceSpanWeeks: 8,
      targetDifficulty: '中等',
      targetMasteryLevel: '良好',
      currentChapterNote: '期中阶段核心章节梳理',
      studyRhythm: 'full_time',
      customCycleDays: 1,
      availableHoursPerDay: 6.5
    },
    plan: null,
    artCalculation: null,
    thresholds: {
      redErrorRate: 0.40,
      yellowErrorRate: 0.15,
      redConsecutiveWrong: 2
    },
    progress: {},
    tasks: [],
    examScores: [],
    clearedRedCount: 0,
    adminPolishedCommentary: ''
  };

  let state = loadSavedState();
  let accessCode = sessionStorage.getItem(SESSION_CODE_KEY) || '';
  let canSwitchAdmin = sessionStorage.getItem(SESSION_CAN_ADMIN_KEY) === '1';
  let bootstrap = null;
  let paperDraft = null;
  let currentPack = null;
  let currentExam = null;
  let currentExamWarnings = [];
  let examViewMode = 'student';
  let walletSummary = null;
  let ingestPreviewItems = [];
  let cloudSyncTimer = null;
  let trendChartInstance = null;
  let radarChartInstance = null;
  const openChapterIds = new Set();
  const d1DrillState = {
    open: false,
    kind: 'qb',
    stage: 'junior',
    subjectKey: 'math',
    page: 1,
    pageSize: 20,
    q: '',
    chapterId: '',
    lastKbItems: []
  };

  const $ = id => document.getElementById(id);

  function renderMathInContainer(el, retryCount = 0) {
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
      } catch (_) { /* keep raw LaTeX text fallback */ }
      return;
    }
    if (retryCount < 10) {
      setTimeout(() => renderMathInContainer(el, retryCount + 1), 220);
    }
  }

  // ==================== 高中历史《六维一体深度解析》卡片渲染 & 一键收藏 ====================
  const histStudyRegistry = new Map();

  function parseHistoryStudyPayload(q = {}) {
    let raw = q.histStudy || q.hist_study || null;
    if (!raw && typeof q.hist_study_json === 'string' && q.hist_study_json.trim()) {
      try { raw = JSON.parse(q.hist_study_json); } catch (_) { raw = null; }
    }
    if (!raw || typeof raw !== 'object') {
      return {
        reasoningType: '',
        thinkingSteps: { step1Clues: '', step2Era: '', step3Options: '' },
        timeline: [],
        coreOverview: { background: '', figures: '', measures: '', impact: '' },
        textbookTrace: { book: '', unit: '', lesson: '', subheading: '', approxPage: '', quote: '' },
        stickyNotes: [],
        hasRichData: false
      };
    }
    const thinkingSteps = {
      step1Clues: String(raw.thinkingSteps?.step1Clues || raw.thinking_steps?.step1_clues || '').trim(),
      step2Era: String(raw.thinkingSteps?.step2Era || raw.thinking_steps?.step2_era || '').trim(),
      step3Options: String(raw.thinkingSteps?.step3Options || raw.thinking_steps?.step3_options || '').trim()
    };
    const timeline = Array.isArray(raw.timeline)
      ? raw.timeline.map(t => t && typeof t === 'object' ? ({
          year: String(t.year || t.time || '').trim(),
          event: String(t.event || t.title || '').trim(),
          significance: String(t.significance || t.impact || '').trim()
        }) : null).filter(Boolean)
      : [];
    const coreOverview = {
      background: String(raw.coreOverview?.background || raw.core_overview?.background || '').trim(),
      figures: String(raw.coreOverview?.figures || raw.core_overview?.figures || '').trim(),
      measures: String(raw.coreOverview?.measures || raw.core_overview?.measures || '').trim(),
      impact: String(raw.coreOverview?.impact || raw.core_overview?.impact || '').trim()
    };
    const textbookTrace = {
      book: String(raw.textbookTrace?.book || raw.textbook_trace?.book || '').trim(),
      unit: String(raw.textbookTrace?.unit || raw.textbook_trace?.unit || '').trim(),
      lesson: String(raw.textbookTrace?.lesson || raw.textbook_trace?.lesson || '').trim(),
      subheading: String(raw.textbookTrace?.subheading || raw.textbook_trace?.subheading || '').trim(),
      approxPage: String(raw.textbookTrace?.approxPage || raw.textbook_trace?.approx_page || '').trim(),
      quote: String(raw.textbookTrace?.quote || raw.textbook_trace?.quote || '').trim()
    };
    const stickyNotes = Array.isArray(raw.stickyNotes || raw.sticky_notes)
      ? (raw.stickyNotes || raw.sticky_notes).map(s => s && typeof s === 'object' ? ({
          title: String(s.title || '高分知识贴').trim(),
          content: String(s.content || '').trim()
        }) : null).filter(x => x && x.content)
      : [];
    const reasoningType = String(raw.reasoningType || raw.reasoning_type || '').trim();
    const hasRichData = Boolean(
      reasoningType && thinkingSteps.step1Clues && timeline.length >= 3 && coreOverview.background && textbookTrace.book
    );
    return { reasoningType, thinkingSteps, timeline, coreOverview, textbookTrace, stickyNotes, hasRichData };
  }

  function isHistoryQuestion(q = {}, fallbackSubjectKey = '') {
    const subj = String(q.subjectKey || q.subject_key || q.subject || fallbackSubjectKey || '').toLowerCase();
    const stg = String(q.stage || 'senior').toLowerCase();
    if ((subj === 'hist' || subj === 'history' || subj === '历史') && stg === 'senior') return true;
    return parseHistoryStudyPayload(q).hasRichData;
  }

  function renderHistoryBodySectionsHtml(study = {}, { quizMode = false } = {}) {
    const maskCls = quizMode ? 'quiz-mask-target' : '';
    const timelineHtml = (study.timeline || []).length
      ? `
        <div class="hist-sec-box">
          <div class="hist-sec-title">⏳ 板块② · 全景历史时间线与关联延伸</div>
          <div class="hist-timeline-list">
            ${study.timeline.map(t => `
              <div class="hist-tl-node">
                <span class="hist-tl-year">${escapeHtml(t.year || '')}</span>
                <strong>${escapeHtml(t.event || '')}</strong>
                ${t.significance ? ` — <span class="${maskCls}">${escapeHtml(t.significance)}</span>` : ''}
              </div>
            `).join('')}
          </div>
        </div>
      ` : '';

    const core = study.coreOverview || {};
    const coreHtml = (core.background || core.figures || core.measures || core.impact)
      ? `
        <div class="hist-sec-box">
          <div class="hist-sec-title">📋 板块③ · 核心考点全景概况（四要素结构化笔记）</div>
          <div class="hist-core-grid">
            <div class="hist-core-cell"><h5>【历史背景/原因】</h5><span class="${maskCls}">${escapeHtml(core.background)}</span></div>
            <div class="hist-core-cell"><h5>【核心人物/派别】</h5><span class="${maskCls}">${escapeHtml(core.figures)}</span></div>
            <div class="hist-core-cell"><h5>【主要举措/内容】</h5><span class="${maskCls}">${escapeHtml(core.measures)}</span></div>
            <div class="hist-core-cell"><h5>【历史影响/评价】</h5><span class="${maskCls}">${escapeHtml(core.impact)}</span></div>
          </div>
        </div>
      ` : '';

    const tb = study.textbookTrace || {};
    const traceHtml = tb.book
      ? `
        <div class="hist-textbook-box">
          <div class="hist-sec-title" style="color:#92400E;">📖 板块④ · 人教版统编教材精准溯源</div>
          <div>
            <strong>${escapeHtml(tb.book)}</strong>
            ${tb.unit ? ` · ${escapeHtml(tb.unit)}` : ''}
            ${tb.lesson ? ` · <strong>${escapeHtml(tb.lesson)}</strong>` : ''}
            ${tb.subheading ? ` · 子目：${escapeHtml(tb.subheading)}` : ''}
            ${tb.approxPage ? ` <span class="badge badge-gold">${escapeHtml(tb.approxPage)}</span>` : ''}
          </div>
          ${tb.quote ? `<blockquote class="hist-textbook-quote">“${escapeHtml(tb.quote)}”</blockquote>` : ''}
        </div>
      ` : '';

    const stickyHtml = (study.stickyNotes || []).length
      ? `
        <div class="hist-sec-box">
          <div class="hist-sec-title" style="color:#166534;">📌 板块⑤ · 高分知识贴（易混辨析 / 答题模板）</div>
          <div class="hist-sticky-list">
            ${study.stickyNotes.map(s => `
              <div class="hist-sticky-note">
                <div style="font-weight:700; margin-bottom:3px;">💡 ${escapeHtml(s.title)}</div>
                <div class="${maskCls}">${escapeHtml(s.content)}</div>
              </div>
            `).join('')}
          </div>
        </div>
      ` : '';

    return { timelineHtml, coreHtml, traceHtml, stickyHtml };
  }

  function renderHistoryStudyPanelHtml(q = {}, ctxKey = '', options = {}) {
    const study = parseHistoryStudyPayload(q);
    const qId = String(q.qId || q.q_id || ctxKey);
    const safeCtx = `hist_${ctxKey}_${qId}`.replace(/[^a-zA-Z0-9_-]/g, '_');
    const answerText = String(q.answer || q.answer_text || '略').trim();
    const fallbackAna = String(q.analysis || q.analysis_text || '略').trim();
    const title = String(options.title || q.manualNodeTitle || q.chapterTitle || '高中历史核心考点知识卡').trim();

    histStudyRegistry.set(safeCtx, {
      qId,
      ctxKey,
      options: { ...options, title },
      rawQuestion: q,
      title,
      study
    });

    if (!study.hasRichData) {
      const canAiEnrich = Boolean(qId && !qId.startsWith('seed_'));
      return `
        <div class="hist-study-card" data-hist-ctx="${escapeHtml(safeCtx)}">
          <div class="hist-study-head">
            <div class="hist-head-left">
              <strong style="font-size:13px;">🏛️ 高中历史精讲解析</strong>
              <span class="hist-reasoning-pill">待重构为《六维一体深度解析》</span>
            </div>
            ${canAiEnrich ? `<button type="button" class="btn btn-outline btn-sm no-print" style="background:#fff; color:var(--primary);" data-hist-enrich="${escapeHtml(safeCtx)}">✨ 立即 AI 生成六维深度解析</button>` : ''}
          </div>
          <div class="hist-study-body">
            <div><strong>【参考答案】</strong><span style="white-space:pre-wrap;">${escapeHtml(answerText)}</span></div>
            <div><strong>【解析】</strong>${renderQuestionExplanation(fallbackAna)}</div>
            ${options.mappingHtml || ''}
          </div>
        </div>
      `;
    }

    const rCls = study.reasoningType === '时间推理' ? 'is-time' : (study.reasoningType === '事件推理' ? 'is-event' : '');
    const { timelineHtml, coreHtml, traceHtml, stickyHtml } = renderHistoryBodySectionsHtml(study);

    return `
      <div class="hist-study-card" data-hist-ctx="${escapeHtml(safeCtx)}">
        <div class="hist-study-head">
          <div class="hist-head-left">
            <strong style="font-size:13px;">🏛️ 《六维一体深度解析》</strong>
            <span class="hist-reasoning-pill ${rCls}">🧭 ${escapeHtml(study.reasoningType)}</span>
          </div>
          ${knowledgeCardSaveButton('hist', safeCtx)}
        </div>
        <div class="hist-study-body">
          <div class="hist-sec-box">
            <div class="hist-sec-title">🧭 板块① · 破题思维导航 · 三步思维链</div>
            <div style="margin-bottom:6px; font-size:13px;"><strong>【参考答案】</strong>${escapeHtml(answerText)}</div>
            <div class="hist-thinking-steps">
              <div class="hist-step-row"><strong>第一步 · 抓题眼：</strong>${escapeHtml(study.thinkingSteps.step1Clues)}</div>
              <div class="hist-step-row"><strong>第二步 · 联时代：</strong>${escapeHtml(study.thinkingSteps.step2Era)}</div>
              <div class="hist-step-row"><strong>第三步 · 排干扰：</strong>${escapeHtml(study.thinkingSteps.step3Options)}</div>
            </div>
            ${options.mappingHtml || ''}
          </div>
          ${timelineHtml}
          ${coreHtml}
          ${traceHtml}
          ${stickyHtml}
        </div>
      </div>
    `;
  }

  function knowledgeCardSaveButton(subject, key) {
    return `<button type="button" class="btn btn-outline btn-sm no-print knowledge-card-save" data-card-subject="${subject}" data-save-knowledge-card="${escapeHtml(key)}">+ 收藏本考点知识卡至我的笔记</button>`;
  }

  function geographyNoteButton(q, context = {}) {
    const id = q.qId || q.q_id;
    const stage = q.stage || context.stage;
    const subject = q.subjectKey || q.subject_key || context.subjectKey;
    return stage === 'senior' && subject === 'geo' && id && !q.needsBankReplenish
      ? knowledgeCardSaveButton('geo', id) : '';
  }

  function wrongQuestionButton(q, context = {}) {
    const id = q.qId || q.q_id;
    const stage = q.stage || context.stage;
    const subject = q.subjectKey || q.subject_key || context.subjectKey;
    if (stage !== 'senior' || !['geo', 'hist', 'en', 'politics'].includes(subject) || !id || q.needsBankReplenish || String(id).startsWith('seed_')) return '';
    return `<button type="button" class="btn btn-outline btn-sm no-print" data-card-subject="${subject}" data-save-knowledge-card="${escapeHtml(id)}" data-note-kind="wrong_question">＋ 加入错题本</button>`;
  }

  async function saveKnowledgeCard(triggerBtn) {
    const { cardSubject: subject, saveKnowledgeCard: key } = triggerBtn.dataset;
    const wrongQuestion = triggerBtn.dataset.noteKind === 'wrong_question';
    const payload = wrongQuestion
      ? { sourceQuestionId: key, noteType: 'wrong_question' }
      : (subject === 'hist'
        ? (() => {
            const entry = histStudyRegistry.get(key);
            if (!entry?.study?.hasRichData) return null;
            return {
              sourceQuestionId: entry.qId, noteType: 'hist_card',
              title: `${entry.study.textbookTrace?.lesson || entry.title} · 考点六维知识卡`,
              contentJson: { histStudy: entry.study }
            };
          })()
        : (subject === 'politics'
          ? (() => {
              const entry = politicsStudyRegistry.get(key);
              if (!entry?.study?.hasRichData) return null;
              return {
                sourceQuestionId: entry.qId, noteType: 'politics_card',
                title: `${entry.study.textbookTrace?.lesson || entry.study.problemBreaking?.module || entry.title} · 政治五维考点背诵卡`,
                contentJson: { politicsStudy: entry.study }
              };
            })()
          : (subject === 'math'
            ? (() => {
                const entry = mathStudyRegistry.get(key);
                const mn = entry?.masterNote;
                if (!entry || !mn || !(mn.noteMarkdown || mn.coreModel || mn.goldenFormulas)) return null;
                return {
                  sourceQuestionId: entry.qId,
                  noteType: 'math_master_note',
                  title: mn.noteTitle || `${entry.title} · 名师微笔记`,
                  contentJson: {
                    mathMasterNote: {
                      noteTitle: mn.noteTitle || `${entry.title} · 名师微笔记`,
                      noteMarkdown: mn.noteMarkdown || '',
                      coreModel: mn.coreModel || '',
                      goldenFormulas: mn.goldenFormulas || '',
                      pitfallMnemonic: mn.pitfallMnemonic || '',
                      primaryNodeId: entry.primaryNode?.nodeId || '',
                      primaryNodeLabel: [entry.primaryNode?.chapterTitle, entry.primaryNode?.nodeTitle].filter(Boolean).join(' · ')
                    }
                  }
                };
              })()
            : (subject === 'geo' ? { sourceQuestionId: key, noteType: 'geo_card' } : null))));
    if (!payload) return;
    const prevText = triggerBtn ? triggerBtn.textContent : '';
    if (triggerBtn) {
      triggerBtn.disabled = true;
      triggerBtn.textContent = '⏳ 收藏中...';
    }
    try {
      const res = await apiFetch('/api/notes/save', {
        method: 'POST',
        body: JSON.stringify({ studentId: getActiveStudentId(), subject, ...payload })
      });
      if (triggerBtn) {
        const destination = wrongQuestion ? '错题本' : '学习笔记';
        triggerBtn.textContent = res.duplicate ? `✓ 已在${destination}中` : `✓ 已存入${destination}`;
        setTimeout(() => {
          triggerBtn.textContent = prevText;
          triggerBtn.disabled = false;
        }, 1800);
      }
      if (!res.duplicate && !$('viewStudyNotes')?.classList.contains('hidden')) {
        loadStudyNotes();
      }
    } catch (err) {
      alert(`${wrongQuestion ? '加入错题本' : '收藏知识卡'}失败：${err.message}`);
      if (triggerBtn) {
        triggerBtn.textContent = prevText;
        triggerBtn.disabled = false;
      }
    }
  }

  async function enrichSingleHistoryQuestion(ctxKey, triggerBtn) {
    const entry = histStudyRegistry.get(ctxKey);
    if (!entry || !entry.qId) return;
    const card = triggerBtn?.closest('.hist-study-card');
    const prevText = triggerBtn ? triggerBtn.textContent : '';
    if (triggerBtn) {
      triggerBtn.disabled = true;
      triggerBtn.textContent = '⏳ AI 正在按统编教材重构六维深度解析...';
    }
    try {
      const res = await apiFetch('/api/v1/history/enrich-question', {
        method: 'POST',
        body: JSON.stringify({ qId: entry.qId })
      });
      if (!res.histStudy) throw new Error('未能获取到有效的历史六维解析');
      const q = entry.rawQuestion || {};
      q.histStudy = res.histStudy;
      q.hist_study_json = JSON.stringify(res.histStudy);
      if (res.analysis) {
        if ('analysis_text' in q) q.analysis_text = res.analysis;
        if ('analysis' in q || !('analysis_text' in q)) q.analysis = res.analysis;
      }
      if (card) {
        const tmp = document.createElement('div');
        tmp.innerHTML = renderHistoryStudyPanelHtml(q, entry.ctxKey, entry.options || {}).trim();
        const nextCard = tmp.firstElementChild;
        if (nextCard) card.replaceWith(nextCard);
      }
    } catch (err) {
      alert(`AI 重构历史六维解析失败：${err.message}`);
      if (triggerBtn) {
        triggerBtn.textContent = prevText;
        triggerBtn.disabled = false;
      }
    }
  }

  // ==================== 高中政治《五维旗舰深度解析》卡片渲染 & 一键收藏 ====================
  const politicsStudyRegistry = new Map();

  function formatPoliticsReciteHtml(str = '') {
    return escapeHtml(String(str || '')).replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
  }

  function parsePoliticsStudyPayload(q = {}) {
    let raw = q.politicsStudy || q.politics_study || null;
    if (!raw && typeof q.politics_study_json === 'string' && q.politics_study_json.trim()) {
      try { raw = JSON.parse(q.politics_study_json); } catch (_) { raw = null; }
    }
    if (!raw || typeof raw !== 'object') {
      return {
        problemBreaking: { module: '', questionCategory: '', coreSubject: '', materialClues: '' },
        textbookTrace: { book: '', unit: '', lesson: '', frame: '', approxPage: '', corePrinciples: '' },
        deepDerivation: { isSubjective: false, optionAnalysis: [], scoringPoints: [], templateAndHotspot: '' },
        confusableAndRelated: [],
        recitationSummary: [],
        hasRichData: false
      };
    }
    const rawPb = raw.problemBreaking || raw.problem_breaking || {};
    const problemBreaking = {
      module: String(rawPb.module || '').trim(),
      questionCategory: String(rawPb.questionCategory || rawPb.question_category || '').trim(),
      coreSubject: String(rawPb.coreSubject || rawPb.core_subject || '').trim(),
      materialClues: String(rawPb.materialClues || rawPb.material_clues || '').trim()
    };
    const rawTrace = raw.textbookTrace || raw.textbook_trace || {};
    const corePrinciplesRaw = rawTrace.corePrinciples ?? rawTrace.core_principles ?? rawTrace.quote ?? '';
    const corePrinciples = Array.isArray(corePrinciplesRaw)
      ? corePrinciplesRaw.map(x => String(x || '').trim()).filter(Boolean).join('\n')
      : String(corePrinciplesRaw || '').trim();
    const textbookTrace = {
      book: String(rawTrace.book || '').trim(),
      unit: String(rawTrace.unit || '').trim(),
      lesson: String(rawTrace.lesson || '').trim(),
      frame: String(rawTrace.frame || rawTrace.subheading || '').trim(),
      approxPage: String(rawTrace.approxPage || rawTrace.approx_page || '').trim(),
      corePrinciples
    };
    const rawDeep = raw.deepDerivation || raw.deep_derivation || {};
    const optionAnalysis = Array.isArray(rawDeep.optionAnalysis || rawDeep.option_analysis)
      ? (rawDeep.optionAnalysis || rawDeep.option_analysis).map(o => o && typeof o === 'object' ? ({
          label: String(o.label || '').trim(),
          status: String(o.status || 'wrong').trim().toLowerCase(),
          trapType: String(o.trapType || o.trap_type || '').trim(),
          analysis: String(o.analysis || '').trim()
        }) : null).filter(Boolean)
      : [];
    const scoringPoints = Array.isArray(rawDeep.scoringPoints || rawDeep.scoring_points)
      ? (rawDeep.scoringPoints || rawDeep.scoring_points).map((sp, i) => sp && typeof sp === 'object' ? ({
          pointTitle: String(sp.pointTitle || sp.point_title || `采分点${i + 1}`).trim(),
          principle: String(sp.principle || '').trim(),
          materialAnalysis: String(sp.materialAnalysis || sp.material_analysis || '').trim()
        }) : null).filter(Boolean)
      : [];
    const deepDerivation = {
      isSubjective: Boolean(rawDeep.isSubjective ?? (scoringPoints.length > 0 && optionAnalysis.length === 0)),
      optionAnalysis,
      scoringPoints,
      templateAndHotspot: String(rawDeep.templateAndHotspot || rawDeep.template_and_hotspot || '').trim()
    };
    const confusableAndRelated = Array.isArray(raw.confusableAndRelated || raw.confusable_and_related)
      ? (raw.confusableAndRelated || raw.confusable_and_related).map(c => c && typeof c === 'object' ? ({
          title: String(c.title || '易混辨析').trim(),
          distinction: String(c.distinction || c.content || '').trim()
        }) : null).filter(x => x && x.distinction)
      : [];
    const rawRecite = raw.recitationSummary || raw.recitation_summary || raw.recitationPoints || [];
    const recitationSummary = Array.isArray(rawRecite)
      ? rawRecite.map((r, i) => {
          if (typeof r === 'string' && r.trim()) return { title: `必背核心原理 ${i + 1}`, content: r.trim() };
          if (!r || typeof r !== 'object') return null;
          const content = String(r.content || r.text || r.summary || '').trim();
          if (!content) return null;
          return { title: String(r.title || `必背核心原理 ${i + 1}`).trim(), content };
        }).filter(Boolean)
      : [];
    const hasRichData = Boolean(
      problemBreaking.module &&
      textbookTrace.book &&
      (deepDerivation.optionAnalysis.length >= 2 || deepDerivation.scoringPoints.length >= 2)
    );
    return { problemBreaking, textbookTrace, deepDerivation, confusableAndRelated, recitationSummary, hasRichData };
  }

  function isPoliticsQuestion(q = {}, fallbackSubjectKey = '') {
    const subj = String(q.subjectKey || q.subject_key || q.subject || fallbackSubjectKey || '').toLowerCase();
    const stg = String(q.stage || 'senior').toLowerCase();
    if ((subj === 'politics' || subj === '政治' || subj === '思想政治') && stg === 'senior') return true;
    return parsePoliticsStudyPayload(q).hasRichData;
  }

  function renderPoliticsBodySectionsHtml(study = {}, { quizMode = false, answerText = '', mappingHtml = '' } = {}) {
    const maskCls = quizMode ? 'quiz-mask-target' : '';
    const pb = study.problemBreaking || {};
    const tt = study.textbookTrace || {};
    const dd = study.deepDerivation || {};
    const confs = study.confusableAndRelated || [];

    const sec1Html = `
      <div class="hist-sec-box">
        <div class="hist-sec-title">🎯 板块① · 设问与材料破题</div>
        ${answerText ? `<div style="margin-bottom:6px; font-size:13px;"><strong>【参考答案】</strong><span class="${maskCls}" style="white-space:pre-wrap;">${escapeHtml(answerText)}</span></div>` : ''}
        <div class="pol-meta-strip">
          ${pb.module ? `<span class="badge badge-navy">📘 ${escapeHtml(pb.module)}</span>` : ''}
          ${pb.questionCategory ? `<span class="badge badge-gold">🧭 设问：${escapeHtml(pb.questionCategory)}</span>` : ''}
          ${pb.coreSubject ? `<span class="pol-actor-badge">👤 核心行为主体：${escapeHtml(pb.coreSubject)}</span>` : ''}
        </div>
        ${pb.materialClues ? `<div class="hist-step-row"><strong>关键信息句与逻辑转向：</strong><span class="${maskCls}">${escapeHtml(pb.materialClues)}</span></div>` : ''}
        ${mappingHtml || ''}
      </div>
    `;

    const sec2Html = tt.book ? `
      <div class="hist-textbook-box">
        <div class="hist-sec-title" style="color:#92400E;">📖 板块② · 统编版教材精准溯源</div>
        <div>
          <strong>${escapeHtml(tt.book)}</strong>
          ${tt.unit ? ` · ${escapeHtml(tt.unit)}` : ''}
          ${tt.lesson ? ` · <strong>${escapeHtml(tt.lesson)}</strong>` : ''}
          ${tt.frame ? ` · ${escapeHtml(tt.frame)}` : ''}
          ${tt.approxPage ? ` <span class="badge badge-gold">📄 ${escapeHtml(tt.approxPage)}</span>` : ''}
        </div>
        ${tt.corePrinciples ? `<blockquote class="hist-textbook-quote"><span class="${maskCls}" style="white-space:pre-wrap;">${escapeHtml(tt.corePrinciples)}</span></blockquote>` : ''}
      </div>
    ` : '';

    let sec3Body = '';
    if (dd.optionAnalysis?.length) {
      sec3Body += `
        <div class="pol-limb-grid">
          ${dd.optionAnalysis.map(o => {
            const st = o.status === 'correct' ? 'is-correct' : (o.status === 'summary' ? 'is-summary' : 'is-wrong');
            const badgeText = o.status === 'correct'
              ? `✓ 逻辑闭环入选${o.trapType && o.trapType !== '正确入选' ? ` · ${o.trapType}` : ''}`
              : (o.status === 'summary' ? '◎ 综合结论' : `✗ 设错陷阱：${o.trapType || '排除'}`);
            return `
              <div class="pol-limb-card ${st}">
                <div class="pol-limb-head">
                  <strong>${escapeHtml(o.label)}</strong>
                  <span class="pol-trap-tag ${st}">${escapeHtml(badgeText)}</span>
                </div>
                <div class="${maskCls}">${escapeHtml(o.analysis)}</div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }
    if (dd.scoringPoints?.length) {
      sec3Body += `
        <div class="pol-limb-grid" style="margin-top:${dd.optionAnalysis?.length ? '8px' : '0'};">
          ${dd.scoringPoints.map(sp => `
            <div class="pol-scoring-card">
              <div style="font-weight:700; color:var(--primary); font-size:12.8px;">📌 ${escapeHtml(sp.pointTitle)}</div>
              <div class="pol-scoring-split">
                <div class="pol-scoring-col">
                  <div style="font-weight:700; color:#1E40AF; font-size:11.8px; margin-bottom:2px;">教材核心原理 / 规范术语</div>
                  <div class="${maskCls}">${escapeHtml(sp.principle)}</div>
                </div>
                <div class="pol-scoring-col">
                  <div style="font-weight:700; color:#047857; font-size:11.8px; margin-bottom:2px;">结合材料精准分析</div>
                  <div class="${maskCls}">${escapeHtml(sp.materialAnalysis)}</div>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }
    if (dd.templateAndHotspot) {
      sec3Body += `
        <div class="pol-hotspot-box">
          <strong>🧭 答题思路模板与时政热点升华点拨：</strong>
          <div class="${maskCls}" style="margin-top:2px; white-space:pre-wrap;">${escapeHtml(dd.templateAndHotspot)}</div>
        </div>
      `;
    }
    const sec3Html = sec3Body ? `
      <div class="hist-sec-box">
        <div class="hist-sec-title">⚖️ 板块③ · ${dd.isSubjective ? '高考阅卷采分拆解与模板升华' : '深度解析与逐肢排雷推导'}</div>
        ${sec3Body}
      </div>
    ` : '';

    const sec4Html = confs.length ? `
      <div class="hist-sec-box">
        <div class="hist-sec-title" style="color:#9A3412;">📌 板块④ · 易混易错对比辨析与关联考点</div>
        <div class="pol-confusable-grid">
          ${confs.map(c => `
            <div class="pol-confusable-card">
              <div style="font-weight:700; margin-bottom:3px;">⚖️ ${escapeHtml(c.title)}</div>
              <div class="${maskCls}">${escapeHtml(c.distinction)}</div>
            </div>
          `).join('')}
        </div>
      </div>
    ` : '';

    const recites = study.recitationSummary || [];
    const sec5Html = recites.length ? `
      <div class="hist-sec-box">
        <div class="hist-sec-title" style="color:#5B21B6;">🧠 板块⑤ · 相关需背诵知识总结（统编教材主干原理 · 规范术语金句 · 答题依据）</div>
        <div class="pol-recite-list">
          ${recites.map(r => `
            <div class="pol-recite-card">
              <div class="pol-recite-title">🔖 ${escapeHtml(r.title)}</div>
              <div class="pol-recite-body ${maskCls}" style="white-space:pre-wrap;">${formatPoliticsReciteHtml(r.content)}</div>
            </div>
          `).join('')}
        </div>
      </div>
    ` : '';

    return { sec1Html, sec2Html, sec3Html, sec4Html, sec5Html };
  }

  function renderPoliticsStudyPanelHtml(q = {}, ctxKey = '', options = {}) {
    const study = parsePoliticsStudyPayload(q);
    const qId = String(q.qId || q.q_id || ctxKey);
    const safeCtx = `pol_${ctxKey}_${qId}`.replace(/[^a-zA-Z0-9_-]/g, '_');
    const answerText = String(q.answer || q.answer_text || '略').trim();
    const fallbackAna = String(q.analysis || q.analysis_text || '略').trim();
    const title = String(options.title || q.manualNodeTitle || q.chapterTitle || '高中政治核心考点五维背诵卡').trim();

    politicsStudyRegistry.set(safeCtx, {
      qId,
      ctxKey,
      options: { ...options, title },
      rawQuestion: q,
      title,
      study
    });

    if (!study.hasRichData) {
      const canAiEnrich = Boolean(qId && !qId.startsWith('seed_'));
      return `
        <div class="hist-study-card" data-pol-ctx="${escapeHtml(safeCtx)}">
          <div class="hist-study-head">
            <div class="hist-head-left">
              <strong style="font-size:13px;">⚖️ 高中政治精讲解析</strong>
              <span class="hist-reasoning-pill">待重构为五维旗舰深度解析</span>
            </div>
            ${canAiEnrich ? `<button type="button" class="btn btn-outline btn-sm no-print" style="background:#fff; color:var(--primary);" data-politics-enrich="${escapeHtml(safeCtx)}">✨ 立即 AI 生成五维深度解析</button>` : ''}
          </div>
          <div class="hist-study-body">
            <div><strong>【参考答案】</strong><span style="white-space:pre-wrap;">${escapeHtml(answerText)}</span></div>
            <div><strong>【解析】</strong>${renderQuestionExplanation(fallbackAna)}</div>
            ${options.mappingHtml || ''}
          </div>
        </div>
      `;
    }

    const { sec1Html, sec2Html, sec3Html, sec4Html, sec5Html } = renderPoliticsBodySectionsHtml(study, {
      answerText,
      mappingHtml: options.mappingHtml || ''
    });

    return `
      <div class="hist-study-card" data-pol-ctx="${escapeHtml(safeCtx)}">
        <div class="hist-study-head">
          <div class="hist-head-left">
            <strong style="font-size:13px;">⚖️ 高中政治《五维旗舰深度解析》</strong>
            ${study.problemBreaking.module ? `<span class="hist-reasoning-pill">📘 ${escapeHtml(study.problemBreaking.module)}</span>` : ''}
          </div>
          ${knowledgeCardSaveButton('politics', safeCtx)}
        </div>
        <div class="hist-study-body">
          ${sec1Html}
          ${sec2Html}
          ${sec3Html}
          ${sec4Html}
          ${sec5Html}
        </div>
      </div>
    `;
  }

  async function enrichSinglePoliticsQuestion(ctxKey, triggerBtn) {
    const entry = politicsStudyRegistry.get(ctxKey);
    if (!entry || !entry.qId) return;
    const card = triggerBtn?.closest('.hist-study-card');
    const prevText = triggerBtn ? triggerBtn.textContent : '';
    if (triggerBtn) {
      triggerBtn.disabled = true;
      triggerBtn.textContent = '⏳ AI 正在按统编版七册教材生成五维解析...';
    }
    try {
      const res = await apiFetch('/api/v1/politics/enrich-question', {
        method: 'POST',
        body: JSON.stringify({ qId: entry.qId })
      });
      if (!res.politicsStudy) throw new Error('未能获取到有效的政治五维解析');
      const q = entry.rawQuestion || {};
      q.politicsStudy = res.politicsStudy;
      q.politics_study_json = JSON.stringify(res.politicsStudy);
      if (res.analysis) {
        if ('analysis_text' in q) q.analysis_text = res.analysis;
        if ('analysis' in q || !('analysis_text' in q)) q.analysis = res.analysis;
      }
      if (card) {
        const tmp = document.createElement('div');
        tmp.innerHTML = renderPoliticsStudyPanelHtml(q, entry.ctxKey, entry.options || {}).trim();
        const nextCard = tmp.firstElementChild;
        if (nextCard) card.replaceWith(nextCard);
      }
    } catch (err) {
      alert(`AI 生成高中政治五维解析失败：${err.message}`);
      if (triggerBtn) {
        triggerBtn.textContent = prevText;
        triggerBtn.disabled = false;
      }
    }
  }

  // ==================== 高中数学《九维阶梯式深度学习解析》卡片与名师微笔记 ====================
  const mathStudyRegistry = new Map();

  function parseMathStudyPayload(q = {}) {
    let raw = q.mathStudy || q.math_study || null;
    if (typeof raw === 'string' && raw.trim()) {
      try { raw = JSON.parse(raw); } catch (_) { raw = null; }
    }
    if (!raw && typeof q.math_study_json === 'string' && q.math_study_json.trim()) {
      try { raw = JSON.parse(q.math_study_json); } catch (_) { raw = null; }
    }
    if (!raw || typeof raw !== 'object') {
      return {
        version: '',
        subject: '',
        primaryNode: { nodeId: '', chapterTitle: '', nodeTitle: '', correctedFrom: '' },
        dim1_prerequisites: { textbookRef: '', formulas: [], derivations: [], warmupQuestion: null },
        dim2_decoding: { items: [], goalTranslation: '' },
        dim3_motherModel: { modelName: '', recognitionFeatures: [], mnemonic: '' },
        dim4_multiSolution: {
          standardMethod: { title: '', coreIdea: '', applicableScene: '' },
          shortcutMethod: { title: '', geometricInsight: '', fastPath: '', boundaryWarning: '' }
        },
        dim5_standardSolution: { diagramSvg: '', diagramCaption: '', legend: [], totalScore: '', steps: [] },
        dim6_trapsAndChecks: { traps: [], examChecklistMnemonic: '' },
        dim7_literacyAndTrend: { coreLiteracies: [], gaokaoTrend: '' },
        dim8_graphAndVariants: { relatedNodes: [], variantQuestion: null },
        dim9_masterNote: { noteTitle: '', coreModel: '', goldenFormulas: '', pitfallMnemonic: '', noteMarkdown: '' },
        hasRichData: false
      };
    }

    const pn = raw.primaryNode || {};
    const d1p = raw.dim1_prerequisites || {};
    // 兼容 9 维键名与早期 7 维样张键名
    const d2d = raw.dim2_decoding || raw.dim1_decoding || {};
    const d3m = raw.dim3_motherModel || raw.dim2_motherModel || {};
    const d4ms = raw.dim4_multiSolution || raw.dim3_multiSolution || {};
    const d5s = raw.dim5_standardSolution || raw.dim4_standardSolution || {};
    const d6t = raw.dim6_trapsAndChecks || raw.dim5_trapsAndChecks || {};
    const d7l = raw.dim7_literacyAndTrend || raw.dim6_literacyAndTrend || {};
    const d8g = raw.dim8_graphAndVariants || raw.dim7_graphAndVariants || {};
    const d9n = raw.dim9_masterNote || {};

    const formulas = Array.isArray(d1p.formulas)
      ? d1p.formulas.map(f => f && typeof f === 'object' ? ({
          name: String(f.name || f.title || '').trim(),
          formula: String(f.formula || f.expr || '').trim(),
          meaning: String(f.meaning || f.note || '').trim(),
          whenToUse: String(f.whenToUse || f.when_to_use || f.trigger || '').trim()
        }) : null).filter(f => f && (f.name || f.formula))
      : [];

    const derivations = Array.isArray(d1p.derivations)
      ? d1p.derivations.map(dv => dv && typeof dv === 'object' ? ({
          title: String(dv.title || dv.name || '').trim(),
          explanation: String(dv.explanation || dv.content || '').trim()
        }) : null).filter(dv => dv && (dv.title || dv.explanation))
      : [];

    const rawWarm = d1p.warmupQuestion && typeof d1p.warmupQuestion === 'object' ? d1p.warmupQuestion : null;
    const warmupQuestion = rawWarm && (rawWarm.stem || rawWarm.answer)
      ? {
          title: String(rawWarm.title || '基础热身微练（零门槛代入）').trim(),
          stem: String(rawWarm.stem || '').trim(),
          answer: String(rawWarm.answer || '').trim()
        }
      : null;

    const decodingItems = Array.isArray(d2d.items)
      ? d2d.items.map(it => it && typeof it === 'object' ? ({
          cue: String(it.cue || '').trim(),
          type: String(it.type || '').trim(),
          translation: String(it.translation || '').trim(),
          reflex: String(it.reflex || '').trim()
        }) : null).filter(it => it && (it.cue || it.translation))
      : [];

    const steps = Array.isArray(d5s.steps)
      ? d5s.steps.map(st => st && typeof st === 'object' ? ({
          partLabel: String(st.partLabel || st.part || '').trim(),
          stepTitle: String(st.stepTitle || st.title || '').trim(),
          content: String(st.content || st.body || '').trim(),
          scoringPoint: String(st.scoringPoint || st.scoringTag || '').trim(),
          scoreTag: String(st.scoreTag || st.score || '').trim()
        }) : null).filter(st => st && (st.content || st.stepTitle))
      : [];

    const traps = Array.isArray(d6t.traps)
      ? d6t.traps.map(tr => {
          if (typeof tr === 'string') {
            const clean = tr.trim();
            return clean ? { trapTitle: clean, wrongReason: '', selfCheckAction: '' } : null;
          }
          if (!tr || typeof tr !== 'object') return null;
          const trapTitle = String(tr.trapTitle || tr.trap || tr.title || '').trim();
          const wrongReason = String(tr.wrongReason || tr.reason || '').trim();
          const selfCheckAction = String(tr.selfCheckAction || tr.avoid || tr.fix || '').trim();
          return (trapTitle || wrongReason || selfCheckAction) ? { trapTitle, wrongReason, selfCheckAction } : null;
        }).filter(Boolean)
      : [];

    const relatedNodes = Array.isArray(d8g.relatedNodes)
      ? d8g.relatedNodes.map(rn => rn && typeof rn === 'object' ? ({
          nodeId: String(rn.nodeId || '').trim(),
          relationType: String(rn.relationType || rn.relation || '关联考点').trim(),
          chapterTitle: String(rn.chapterTitle || '').trim(),
          nodeTitle: String(rn.nodeTitle || rn.title || '').trim(),
          reason: String(rn.reason || '').trim()
        }) : null).filter(rn => rn && rn.nodeId)
      : [];

    const rawVar = d8g.variantQuestion && typeof d8g.variantQuestion === 'object' ? d8g.variantQuestion : null;
    const variantQuestion = rawVar && (rawVar.stem || rawVar.answer)
      ? {
          sourceNote: String(rawVar.sourceNote || rawVar.title || '').trim(),
          stem: String(rawVar.stem || '').trim(),
          hint: String(rawVar.hint || '').trim(),
          answer: String(rawVar.answer || '').trim()
        }
      : null;

    const masterNote = {
      noteTitle: String(d9n.noteTitle || '').trim(),
      coreModel: String(d9n.coreModel || '').trim(),
      goldenFormulas: String(d9n.goldenFormulas || '').trim(),
      pitfallMnemonic: String(d9n.pitfallMnemonic || '').trim(),
      noteMarkdown: String(d9n.noteMarkdown || '').trim()
    };

    const diagramSvg = String(d5s.diagramSvg || q.diagramSvg || q.diagram_svg || '').trim();
    const hasRichData = Boolean(
      formulas.length ||
      decodingItems.length ||
      String(d3m.modelName || '').trim() ||
      steps.length ||
      traps.length ||
      diagramSvg.startsWith('<svg') ||
      masterNote.noteMarkdown ||
      masterNote.coreModel ||
      masterNote.goldenFormulas ||
      masterNote.pitfallMnemonic
    );

    return {
      version: String(raw.version || '2.0-9dim'),
      subject: String(raw.subject || 'senior_math'),
      primaryNode: {
        nodeId: String(pn.nodeId || q.manualNodeId || q.manual_node_id || '').trim(),
        chapterTitle: String(pn.chapterTitle || q.chapterTitle || '').trim(),
        nodeTitle: String(pn.nodeTitle || q.manualNodeTitle || '').trim(),
        correctedFrom: String(pn.correctedFrom || '').trim()
      },
      dim1_prerequisites: {
        textbookRef: String(d1p.textbookRef || '').trim(),
        formulas,
        derivations,
        warmupQuestion
      },
      dim2_decoding: {
        items: decodingItems,
        goalTranslation: String(d2d.goalTranslation || '').trim()
      },
      dim3_motherModel: {
        modelName: String(d3m.modelName || '').trim(),
        recognitionFeatures: Array.isArray(d3m.recognitionFeatures)
          ? d3m.recognitionFeatures.map(x => String(x || '').trim()).filter(Boolean)
          : [],
        mnemonic: String(d3m.mnemonic || '').trim()
      },
      dim4_multiSolution: {
        standardMethod: {
          title: String(d4ms.standardMethod?.title || '常规通法（保底得分法）').trim(),
          coreIdea: String(d4ms.standardMethod?.coreIdea || '').trim(),
          applicableScene: String(d4ms.standardMethod?.applicableScene || '').trim()
        },
        shortcutMethod: {
          title: String(d4ms.shortcutMethod?.title || '二级结论 / 巧解秒杀（高分提速法）').trim(),
          geometricInsight: String(d4ms.shortcutMethod?.geometricInsight || '').trim(),
          fastPath: String(d4ms.shortcutMethod?.fastPath || '').trim(),
          boundaryWarning: String(d4ms.shortcutMethod?.boundaryWarning || '').trim()
        }
      },
      dim5_standardSolution: {
        diagramSvg,
        diagramCaption: String(d5s.diagramCaption || '').trim(),
        legend: Array.isArray(d5s.legend)
          ? d5s.legend.map(lg => lg && typeof lg === 'object' ? ({
              color: String(lg.color || '#2563EB').trim(),
              label: String(lg.label || '').trim()
            }) : null).filter(lg => lg && lg.label)
          : [],
        totalScore: String(d5s.totalScore || '').trim(),
        steps
      },
      dim6_trapsAndChecks: {
        traps,
        examChecklistMnemonic: String(d6t.examChecklistMnemonic || '').trim()
      },
      dim7_literacyAndTrend: {
        coreLiteracies: Array.isArray(d7l.coreLiteracies)
          ? d7l.coreLiteracies.map(cl => typeof cl === 'string'
              ? { name: cl.trim(), manifest: '' }
              : (cl && typeof cl === 'object' ? { name: String(cl.name || '').trim(), manifest: String(cl.manifest || '').trim() } : null)
            ).filter(cl => cl && cl.name)
          : [],
        gaokaoTrend: String(d7l.gaokaoTrend || '').trim()
      },
      dim8_graphAndVariants: {
        relatedNodes,
        variantQuestion
      },
      dim9_masterNote: masterNote,
      hasRichData
    };
  }

  function hasMathStudy(q = {}, fallbackSubjectKey = '', fallbackStage = '') {
    const stg = String(q.stage || fallbackStage || '').toLowerCase();
    const subj = String(q.subjectKey || q.subject_key || q.subject || fallbackSubjectKey || '').toLowerCase();
    return stg === 'senior' && (subj === 'math' || subj === '数学') && parseMathStudyPayload(q).hasRichData;
  }

  function renderMathTextBlock(text) {
    return `<div class="math-prose">${renderExplanationInlineText(String(text || '').trim())}</div>`;
  }

  function renderMathStudyPanelHtml(q = {}, ctxKey = '', options = {}) {
    const study = parseMathStudyPayload(q);
    if (!study.hasRichData) return '';
    const qId = String(q.qId || q.q_id || ctxKey);
    const safeCtx = `math_${ctxKey}_${qId}`.replace(/[^a-zA-Z0-9_-]/g, '_');
    const answerText = String(q.answer || q.answer_text || '').trim();
    const {
      primaryNode: pn,
      dim1_prerequisites: d1,
      dim2_decoding: d2,
      dim3_motherModel: d3,
      dim4_multiSolution: d4,
      dim5_standardSolution: d5,
      dim6_trapsAndChecks: d6,
      dim7_literacyAndTrend: d7,
      dim8_graphAndVariants: d8,
      dim9_masterNote: d9
    } = study;

    const panelTitle = String(options.title || pn.nodeTitle || pn.chapterTitle || '高中数学核心考点微笔记').trim();
    mathStudyRegistry.set(safeCtx, {
      qId,
      title: panelTitle,
      primaryNode: pn,
      masterNote: d9
    });

    const safeDiagramSvg = sanitizeSafeSvg(d5.diagramSvg);

    const dim1Html = (d1.formulas.length || d1.derivations.length || d1.warmupQuestion) ? `
      <details class="math-study-dim math-dim-prereq" open>
        <summary class="math-dim-summary is-prereq">
          <span class="math-dim-num is-prereq">维度一</span>
          <strong>前置基石与课本溯源</strong>
          <span class="math-dim-hint">基础公式清单 · 推导由来 · 零门槛热身</span>
        </summary>
        <div class="math-dim-body">
          ${d1.textbookRef ? `<div class="math-tb-ref">📚 <strong>教材溯源：</strong>${renderExplanationInlineText(d1.textbookRef)}</div>` : ''}
          ${d1.formulas.length ? `
            <div>
              <div class="math-sub-heading" style="color:#065F46;">📐 1. 课本公式与定理清单</div>
              <div class="math-prereq-formulas">
                ${d1.formulas.map(f => `
                  <div class="math-formula-card">
                    <div class="math-formula-name">${escapeHtml(f.name)}</div>
                    <div class="math-formula-expr">${renderExplanationInlineText(f.formula)}</div>
                    ${f.meaning ? `<div class="math-formula-meaning">${renderExplanationInlineText(f.meaning)}</div>` : ''}
                    ${f.whenToUse ? `<div class="math-formula-trigger">👉 <strong>什么时候用：</strong>${renderExplanationInlineText(f.whenToUse)}</div>` : ''}
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}
          ${d1.derivations.length ? `
            <div>
              <div class="math-sub-heading" style="color:#065F46;">💡 2. 公式由来与通俗推导（弄懂底层逻辑）</div>
              <div class="math-prereq-derivations">
                ${d1.derivations.map(dv => `
                  <div class="math-derivation-card">
                    <div class="math-deriv-title">🔹 ${renderExplanationInlineText(dv.title)}</div>
                    <div class="math-deriv-body">${renderMathTextBlock(dv.explanation)}</div>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}
          ${d1.warmupQuestion ? `
            <div class="math-warmup-card">
              <div class="math-warmup-head">
                <strong>🌱 3. ${escapeHtml(d1.warmupQuestion.title || '基础热身微练（零门槛代入）')}</strong>
                <span class="badge badge-green">先拿下基础送分</span>
              </div>
              <div class="math-warmup-stem">${renderMathTextBlock(d1.warmupQuestion.stem)}</div>
              <details class="math-warmup-answer">
                <summary>✅ 点击核对热身微练答案与简解</summary>
                <div class="math-warmup-answer-body">${renderMathTextBlock(d1.warmupQuestion.answer)}</div>
              </details>
            </div>
          ` : ''}
        </div>
      </details>
    ` : '';

    const dim2Html = (d2.items.length || d2.goalTranslation) ? `
      <details class="math-study-dim" open>
        <summary class="math-dim-summary">
          <span class="math-dim-num">维度二</span>
          <strong>审题破译与条件翻译</strong>
          <span class="math-dim-hint">题眼提取 · 第一秒条件反射</span>
        </summary>
        <div class="math-dim-body">
          ${d2.items.length ? `
            <div class="math-decode-grid">
              ${d2.items.map((it, idx) => `
                <div class="math-decode-item">
                  <div class="math-decode-top">
                    <span class="math-cue-badge">题眼 ${idx + 1}</span>
                    ${it.type ? `<span class="badge ${it.type.includes('隐') ? 'badge-gold' : 'badge-navy'}">${escapeHtml(it.type)}</span>` : ''}
                  </div>
                  <div class="math-decode-cue">${renderExplanationInlineText(it.cue)}</div>
                  <div class="math-decode-trans"><strong>数学翻译：</strong>${renderExplanationInlineText(it.translation)}</div>
                  ${it.reflex ? `<div class="math-reflex-pill">⚡ 条件反射：${renderExplanationInlineText(it.reflex)}</div>` : ''}
                </div>
              `).join('')}
            </div>
          ` : ''}
          ${d2.goalTranslation ? `
            <div class="math-goal-banner">
              <strong>🎯 目标等价翻译：</strong>${renderExplanationInlineText(d2.goalTranslation)}
            </div>
          ` : ''}
        </div>
      </details>
    ` : '';

    const dim3Html = (d3.modelName || d3.recognitionFeatures.length || d3.mnemonic) ? `
      <details class="math-study-dim" open>
        <summary class="math-dim-summary">
          <span class="math-dim-num">维度三</span>
          <strong>母题模型与通法归纳</strong>
          ${d3.modelName ? `<span class="math-dim-hint">${escapeHtml(d3.modelName)}</span>` : ''}
        </summary>
        <div class="math-dim-body">
          <div class="math-model-card">
            ${d3.modelName ? `<div class="math-model-name">🏛️ 核心高考模型：<span>${escapeHtml(d3.modelName)}</span></div>` : ''}
            ${d3.recognitionFeatures.length ? `
              <ul class="math-feature-list">
                ${d3.recognitionFeatures.map(f => `<li>${renderExplanationInlineText(f)}</li>`).join('')}
              </ul>
            ` : ''}
            ${d3.mnemonic ? `
              <div class="math-mnemonic-box">
                <div class="math-mnemonic-label">📌 通法口诀与破题流程</div>
                ${renderMathTextBlock(d3.mnemonic)}
              </div>
            ` : ''}
          </div>
        </div>
      </details>
    ` : '';

    const dim4Html = (d4.standardMethod.coreIdea || d4.shortcutMethod.fastPath) ? `
      <details class="math-study-dim" open>
        <summary class="math-dim-summary">
          <span class="math-dim-num">维度四</span>
          <strong>一题多解与思维升维</strong>
          <span class="math-dim-hint">常规保底通法 ⚔ 二级结论秒杀</span>
        </summary>
        <div class="math-dim-body">
          <div class="math-multi-grid">
            <div class="math-method-col is-standard">
              <div class="math-method-head">🛡️ ${escapeHtml(d4.standardMethod.title || '常规通法（保底得分法）')}</div>
              ${d4.standardMethod.coreIdea ? renderMathTextBlock(d4.standardMethod.coreIdea) : ''}
              ${d4.standardMethod.applicableScene ? `<div class="math-scene-note"><strong>适用场景：</strong>${renderExplanationInlineText(d4.standardMethod.applicableScene)}</div>` : ''}
            </div>
            <div class="math-method-col is-shortcut">
              <div class="math-method-head">🚀 ${escapeHtml(d4.shortcutMethod.title || '二级结论 / 巧解秒杀（高分提速法）')}</div>
              ${d4.shortcutMethod.geometricInsight ? `<div class="math-insight-line"><strong>几何/背景洞察：</strong>${renderExplanationInlineText(d4.shortcutMethod.geometricInsight)}</div>` : ''}
              ${d4.shortcutMethod.fastPath ? renderMathTextBlock(d4.shortcutMethod.fastPath) : ''}
              ${d4.shortcutMethod.boundaryWarning ? `<div class="math-boundary-warn"><strong>⚠️ 适用边界与避坑：</strong>${renderExplanationInlineText(d4.shortcutMethod.boundaryWarning)}</div>` : ''}
            </div>
          </div>
        </div>
      </details>
    ` : '';

    const dim5Html = (safeDiagramSvg || d5.steps.length || answerText) ? `
      <details class="math-study-dim" open>
        <summary class="math-dim-summary">
          <span class="math-dim-num">维度五</span>
          <strong>规范作答与步骤拆解</strong>
          <span class="math-dim-hint">${d5.totalScore ? `新高考阅卷标准 · 满分 ${escapeHtml(d5.totalScore)}` : 'KaTeX 规范书写 · 阅卷采分点'}</span>
        </summary>
        <div class="math-dim-body">
          ${safeDiagramSvg ? `
            <div class="math-svg-stage">
              <div class="math-svg-stage-title">🧭 数形结合高精度几何解析图</div>
              <div class="math-svg-frame">${safeDiagramSvg}</div>
              ${d5.legend.length ? `
                <div class="math-svg-legend">
                  ${d5.legend.map(lg => `<span class="math-legend-item"><span class="math-legend-swatch" style="background:${escapeHtml(lg.color)};"></span>${escapeHtml(lg.label)}</span>`).join('')}
                </div>
              ` : ''}
              ${d5.diagramCaption ? `<div class="math-svg-caption">${renderExplanationInlineText(d5.diagramCaption)}</div>` : ''}
            </div>
          ` : ''}
          ${d5.steps.length ? `
            <div class="math-steps-list">
              ${d5.steps.map(st => `
                <div class="math-step-card">
                  <div class="math-step-head">
                    <div class="math-step-title-wrap">
                      ${st.partLabel ? `<span class="badge badge-navy">${escapeHtml(st.partLabel)}</span>` : ''}
                      ${st.stepTitle ? `<strong style="color:var(--primary);">${renderExplanationInlineText(st.stepTitle)}</strong>` : ''}
                    </div>
                    ${(st.scoreTag || st.scoringPoint) ? `
                      <span class="math-score-badge">
                        【阅卷采分点${st.scoreTag ? ` · ${escapeHtml(st.scoreTag)}` : ''}】${st.scoringPoint ? ` ${renderExplanationInlineText(st.scoringPoint)}` : ''}
                      </span>
                    ` : ''}
                  </div>
                  ${renderMathTextBlock(st.content)}
                </div>
              `).join('')}
            </div>
          ` : (answerText ? `<div class="math-step-card"><strong>【参考答案】</strong>${renderMathTextBlock(answerText)}</div>` : '')}
        </div>
      </details>
    ` : '';

    const dim6Html = (d6.traps.length || d6.examChecklistMnemonic) ? `
      <details class="math-study-dim" open>
        <summary class="math-dim-summary">
          <span class="math-dim-num">维度六</span>
          <strong>易错预警与避坑指南</strong>
          <span class="math-dim-hint">高频失分点 · 考场自检口诀</span>
        </summary>
        <div class="math-dim-body">
          ${d6.traps.length ? `
            <div class="math-trap-list">
              ${d6.traps.map((tr, i) => `
                <div class="math-trap-card">
                  <div class="math-trap-title">🚧 陷阱 ${i + 1}：${renderExplanationInlineText(tr.trapTitle)}</div>
                  ${tr.wrongReason ? `<div class="math-trap-reason"><strong>失分机制：</strong>${renderExplanationInlineText(tr.wrongReason)}</div>` : ''}
                  ${tr.selfCheckAction ? `<div class="math-trap-fix"><strong>✅ 避坑自检：</strong>${renderExplanationInlineText(tr.selfCheckAction)}</div>` : ''}
                </div>
              `).join('')}
            </div>
          ` : ''}
          ${d6.examChecklistMnemonic ? `
            <div class="math-checklist-box">
              <strong>🛡️ 考场 30 秒自检口诀：</strong>${renderExplanationInlineText(d6.examChecklistMnemonic)}
            </div>
          ` : ''}
        </div>
      </details>
    ` : '';

    const dim7Html = (d7.coreLiteracies.length || d7.gaokaoTrend) ? `
      <details class="math-study-dim"${options.expandAll ? ' open' : ''}>
        <summary class="math-dim-summary">
          <span class="math-dim-num">维度七</span>
          <strong>核心素养与新高考考情溯源</strong>
          <span class="math-dim-hint">2024–2026 命题趋势</span>
        </summary>
        <div class="math-dim-body">
          ${d7.coreLiteracies.length ? `
            <div class="math-literacy-tags">
              ${d7.coreLiteracies.map(cl => `
                <div class="math-literacy-chip">
                  <strong>🎓 ${escapeHtml(cl.name)}</strong>
                  ${cl.manifest ? `<span>：${renderExplanationInlineText(cl.manifest)}</span>` : ''}
                </div>
              `).join('')}
            </div>
          ` : ''}
          ${d7.gaokaoTrend ? `<div class="math-trend-box"><strong>📈 命题演进与备考启示：</strong>${renderMathTextBlock(d7.gaokaoTrend)}</div>` : ''}
        </div>
      </details>
    ` : '';

    const dim8Html = (d8.relatedNodes.length || d8.variantQuestion) ? `
      <details class="math-study-dim" open>
        <summary class="math-dim-summary">
          <span class="math-dim-num">维度八</span>
          <strong>知识图谱关联与母题变式训练</strong>
          <span class="math-dim-hint">一键跨考点跳转 · 同源变式演练</span>
        </summary>
        <div class="math-dim-body">
          ${d8.relatedNodes.length ? `
            <div class="math-graph-section">
              <div class="math-sub-heading">🕸️ 《高中数学考点过关目录》关联节点（点击直达题库）</div>
              <div class="math-related-nodes">
                ${d8.relatedNodes.map(rn => `
                  <button type="button" class="math-related-node-btn no-print" data-open-node-bank="${escapeHtml(rn.nodeId)}">
                    <div class="math-rn-head">
                      <span class="math-rn-rel">${escapeHtml(rn.relationType)}</span>
                      <span class="math-rn-jump">直达题库 →</span>
                    </div>
                    <div class="math-rn-title">${escapeHtml(rn.chapterTitle ? `${rn.chapterTitle} · ` : '')}${escapeHtml(rn.nodeTitle || rn.nodeId)}</div>
                    ${rn.reason ? `<div class="math-rn-reason">${renderExplanationInlineText(rn.reason)}</div>` : ''}
                  </button>
                `).join('')}
              </div>
            </div>
          ` : ''}
          ${d8.variantQuestion ? `
            <div class="math-variant-card">
              <div class="math-variant-head">
                <strong>🧬 同源母题变式训练</strong>
                ${d8.variantQuestion.sourceNote ? `<span class="badge badge-gold">${escapeHtml(d8.variantQuestion.sourceNote)}</span>` : ''}
              </div>
              <div class="math-variant-stem">${renderMathTextBlock(d8.variantQuestion.stem)}</div>
              <details class="math-variant-answer">
                <summary>🔍 点击展开变式题破题思路与参考答案</summary>
                <div class="math-variant-answer-body">
                  ${d8.variantQuestion.hint ? `<div class="math-variant-hint"><strong>💡 破题提示：</strong>${renderExplanationInlineText(d8.variantQuestion.hint)}</div>` : ''}
                  ${d8.variantQuestion.answer ? `<div class="math-variant-sol"><strong>📝 规范简解：</strong>${renderMathTextBlock(d8.variantQuestion.answer)}</div>` : ''}
                </div>
              </details>
            </div>
          ` : ''}
        </div>
      </details>
    ` : '';

    const hasMasterNote = Boolean(d9.noteMarkdown || d9.coreModel || d9.goldenFormulas);
    const dim9Html = hasMasterNote ? `
      <section class="math-master-note-card" aria-label="名师微笔记一键收藏卡">
        <div class="math-master-note-head">
          <div class="math-master-note-title-wrap">
            <span class="math-dim-num is-note">维度九</span>
            <strong>📒 名师微笔记 · ${escapeHtml(d9.noteTitle || panelTitle)}</strong>
            <span class="badge badge-gold">极简浓缩版 · 考前速览</span>
          </div>
          <button type="button" class="btn btn-primary btn-sm no-print knowledge-card-save" data-card-subject="math" data-save-knowledge-card="${escapeHtml(safeCtx)}">⭐ 一键收藏微笔记到学习笔记</button>
        </div>
        <div class="math-master-note-body">
          ${d9.noteMarkdown
            ? renderMathTextBlock(d9.noteMarkdown)
            : `
              ${d9.coreModel ? `<div class="math-note-row"><strong>【核心模型】</strong>${renderExplanationInlineText(d9.coreModel)}</div>` : ''}
              ${d9.goldenFormulas ? `<div class="math-note-row"><strong>【黄金公式/通法】</strong>${renderExplanationInlineText(d9.goldenFormulas)}</div>` : ''}
              ${d9.pitfallMnemonic ? `<div class="math-note-row"><strong>【考场避坑口诀】</strong>${renderExplanationInlineText(d9.pitfallMnemonic)}</div>` : ''}
            `}
        </div>
      </section>
    ` : '';

    return `
      <div class="math-study-panel" data-math-ctx="${escapeHtml(safeCtx)}">
        <div class="math-study-header">
          <div class="math-header-main">
            <span class="math-panel-title">📐 高中数学《九维阶梯式深度学习解析》</span>
            ${pn.nodeTitle ? `<span class="math-node-pill">🎯 ${escapeHtml(pn.chapterTitle ? `${pn.chapterTitle} · ` : '')}${escapeHtml(pn.nodeTitle)}</span>` : ''}
            ${d3.modelName ? `<span class="math-model-pill">🏛️ ${escapeHtml(d3.modelName)}</span>` : ''}
            ${pn.correctedFrom ? `<span class="math-corrected-pill" title="已自动核校并归位到精确考点节点">✓ 目录已精校归位</span>` : ''}
          </div>
          ${options.mappingHtml || ''}
        </div>
        <div class="math-study-dims">
          ${dim1Html}
          ${dim2Html}
          ${dim3Html}
          ${dim4Html}
          ${dim5Html}
          ${dim6Html}
          ${dim7Html}
          ${dim8Html}
          ${dim9Html}
        </div>
      </div>
    `;
  }

  function renderQuestionImageHtml(imageUrl, altText = '试题配图') {
    const url = String(imageUrl || '').trim();
    if (!url || !(/^(\/q_images\/|https?:\/\/)/i.test(url))) return '';
    return `<div class="exam-q-img-wrap"><img class="exam-q-img" src="${escapeHtml(url)}" alt="${escapeHtml(altText)}" loading="lazy"></div>`;
  }

  function renderQuestionAnswer(value) {
    const answer = String(value ?? '');
    const parts = [];
    let start = 0;
    for (const match of answer.matchAll(/!\[参考作图\]\((https:\/\/pub-[a-f\d]{32}\.r2\.dev\/[^\s()<>"']+\.webp)\)/gi)) {
      parts.push(escapeHtml(answer.slice(start, match.index)), renderQuestionImageHtml(match[1], '参考作图'));
      start = match.index + match[0].length;
    }
    parts.push(escapeHtml(answer.slice(start)));
    return parts.join('');
  }

  function savedQuestionSolution(study) {
    let sections = '';
    if (study.histStudy) {
      const history = parseHistoryStudyPayload({ histStudy: study.histStudy });
      if (history.hasRichData) {
        const { timelineHtml, coreHtml, traceHtml, stickyHtml } = renderHistoryBodySectionsHtml(history);
        const steps = history.thinkingSteps;
        sections = [steps.step1Clues, steps.step2Era, steps.step3Options].map(s => `<p>${escapeHtml(s)}</p>`).join('') +
          timelineHtml + coreHtml + traceHtml + stickyHtml;
      }
    }
    if (study.politicsStudy) {
      const pol = parsePoliticsStudyPayload({ politicsStudy: study.politicsStudy });
      if (pol.hasRichData) {
        const { sec1Html, sec2Html, sec3Html, sec4Html, sec5Html } = renderPoliticsBodySectionsHtml(pol);
        sections = sec1Html + sec2Html + sec3Html + sec4Html + (sec5Html || '');
        return `<div class="geo-note-question"><strong>【参考答案】</strong>${renderQuestionAnswer(study.answer)}</div>` + sections;
      }
    }
    if (study.mathStudy) {
      const mathObj = parseMathStudyPayload({ mathStudy: study.mathStudy });
      if (mathObj.hasRichData) {
        return renderMathStudyPanelHtml({ ...study, stage: 'senior', subjectKey: 'math', mathStudy: study.mathStudy }, 'saved_note');
      }
    }
    return `<div class="geo-note-question"><strong>【参考答案】</strong>${renderQuestionAnswer(study.answer)}</div>` +
      renderQuestionExplanation(study.analysis) + sections;
  }

  // ==================== 高考英语全维度解析 · 双端对照做题 · 三合一归并笔记 ====================
  const enStudyRegistry = new Map();
  const enPassageRegistry = new Map();
  const enPracticeAnswersMap = new Map();
  const enSavedNotesMap = new Map();
  let enSavedNotesLoadedForStudent = '';
  const enUiPrefs = {
    fontSize: 'md',
    showParaNums: true,
    transMode: 'bilingual'
  };
  let enToastTimer = null;
  let enCurrentSelectionCtx = null;

  const studyNotesState = {
    notes: [],
    quizMode: false
  };

  function showEnToast(message = '') {
    const el = $('enToastNotice');
    if (!el || !message) return;
    el.textContent = message;
    el.classList.remove('hidden');
    if (enToastTimer) clearTimeout(enToastTimer);
    enToastTimer = setTimeout(() => {
      el.classList.add('hidden');
    }, 2600);
  }

  function applySavedContentToIndex(sourceQuestionId, content = {}, noteId = '') {
    if (!sourceQuestionId) return;
    const itemWords = new Set((Array.isArray(content.items) ? content.items : []).map(it => String(it.word || '').trim().toLowerCase()).filter(Boolean));
    const questionIds = new Set((Array.isArray(content.questionItems) ? content.questionItems : []).map(it => String(it.unitId || it.no || '').trim()).filter(Boolean));
    const sentenceIds = new Set((Array.isArray(content.sentenceItems) ? content.sentenceItems : []).map(it => String(it.unitId || it.no || '').trim()).filter(Boolean));
    const writingIds = new Set((Array.isArray(content.writingItems) ? content.writingItems : []).map(it => String(it.unitId || it.title || '').trim()).filter(Boolean));
    enSavedNotesMap.set(sourceQuestionId, {
      noteId,
      fullGroupSaved: Boolean(content.fullGroupSaved),
      itemWords,
      questionIds,
      sentenceIds,
      writingIds,
      content
    });
  }

  async function syncEnglishSavedNotesIndex(force = false) {
    if (!accessCode) return;
    const sid = getActiveStudentId();
    if (!force && enSavedNotesLoadedForStudent === sid) return;
    try {
      const res = await apiFetch(`/api/notes/list?studentId=${encodeURIComponent(sid)}&subject=en&limit=120`);
      enSavedNotesMap.clear();
      for (const n of (res.notes || [])) {
        if (n.noteType === 'wrong_question' || !n.sourceQuestionId) continue;
        applySavedContentToIndex(n.sourceQuestionId, n.content || {}, n.id);
      }
      enSavedNotesLoadedForStudent = sid;
    } catch (_) { /* ignore non-blocking index preload */ }
  }

  function isEnglishUnitSaved(qId, unitType, unitKey) {
    const rec = enSavedNotesMap.get(String(qId || ''));
    if (!rec) return false;
    const k = String(unitKey || '').trim();
    if (unitType === 'vocab') return rec.itemWords.has(k.toLowerCase());
    if (unitType === 'question') return rec.questionIds.has(k);
    if (unitType === 'sentence') return rec.sentenceIds.has(k);
    if (unitType === 'writing') return rec.writingIds.has(k);
    return false;
  }

  function refreshEnglishNoteButtonsInDom(qId) {
    const safeQid = String(qId || '');
    const rec = enSavedNotesMap.get(safeQid);
    const fullSaved = Boolean(rec?.fullGroupSaved);
    document.querySelectorAll(`.en-study-box[data-en-qid="${CSS.escape ? CSS.escape(safeQid) : safeQid}"]`).forEach(box => {
      const allBtn = box.querySelector('[data-en-save-all]');
      if (allBtn) {
        allBtn.textContent = fullSaved ? '✓ 整题已入笔记' : '📥 全部加入笔记';
        allBtn.classList.toggle('btn-accent', fullSaved);
        allBtn.classList.toggle('btn-primary', !fullSaved);
      }
      box.querySelectorAll('[data-en-unit-save]').forEach(btn => {
        const uType = btn.dataset.unitType;
        const uId = btn.dataset.unitId;
        const active = isEnglishUnitSaved(safeQid, uType, uId);
        btn.classList.toggle('is-saved', active);
        btn.textContent = active ? '✓ 已收录' : '+ 笔记';
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    });
  }

  function parseEnglishStudyPayload(q = {}) {
    let raw = q.enStudy || q.en_study || null;
    if (!raw && typeof q.en_study_json === 'string' && q.en_study_json.trim()) {
      try { raw = JSON.parse(q.en_study_json); } catch (_) { raw = null; }
    }
    const analysisText = String(q.analysis || q.analysis_text || '').trim();
    let translation = String(raw?.translation || '').trim();
    let fullTranslation = String(raw?.fullTranslation || '').trim();
    let deepAnalysis = String(raw?.deepAnalysis || raw?.analysis || analysisText).trim();
    let vocabHandout = Array.isArray(raw?.vocabHandout || raw?.vocab_handout)
      ? (raw.vocabHandout || raw.vocab_handout)
      : [];

    if (!translation && /【(?:全文|题干)[^】]*译文】/.test(analysisText)) {
      const m = analysisText.match(/【(?:全文|题干)[^】]*译文】([\s\S]*?)(?=【|$)/);
      if (m && m[1]) translation = m[1].trim();
    }

    let paragraphPairs = Array.isArray(raw?.paragraphPairs) ? raw.paragraphPairs : [];
    if (!paragraphPairs.length && translation) {
      const circledRe = /([①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳㉑㉒㉓㉔㉕㉖㉗㉘㉙㉚])\s*([^\n]+)\n\s*(?:中文|译文)[:：]\s*([^\n]+)/g;
      for (const m of translation.matchAll(circledRe)) {
        paragraphPairs.push({ no: m[1], en: m[2].trim(), cn: m[3].trim() });
      }
    }
    if (!fullTranslation) {
      fullTranslation = paragraphPairs.length
        ? paragraphPairs.map(p => p.cn).filter(Boolean).join('\n')
        : translation;
    }

    const questionAnalyses = Array.isArray(raw?.questionAnalyses) ? raw.questionAnalyses : [];
    const longSentences = Array.isArray(raw?.longSentences) ? raw.longSentences : [];
    const writingAnalysis = (raw?.writingAnalysis && typeof raw.writingAnalysis === 'object') ? raw.writingAnalysis : null;
    const meta = (raw?.meta && typeof raw.meta === 'object') ? raw.meta : (q.meta || {});

    vocabHandout = vocabHandout
      .map(v => {
        if (!v || typeof v !== 'object') return null;
        const word = String(v.word || v.term || '').trim();
        if (!word) return null;
        return {
          word,
          phoneticPosMeaning: String(v.phoneticPosMeaning || v.meaning || v.posMeaning || '').trim() || '高频核心词汇',
          wordFamily: String(v.wordFamily || v.derivatives || v.collocations || '').trim() || '常考搭配与变形',
          etymology: String(v.etymology || v.affix || '').trim() || '结合前缀词根与高频搭配记忆',
          synonyms: String(v.synonyms || '').trim() || '语境同义替换',
          polysemy: String(v.polysemy || '').trim() || '注意结合语境辨析熟词生义',
          confusable: String(v.confusable || '').trim() || '注意词形与词义辨析'
        };
      })
      .filter(Boolean);

    return {
      meta,
      translation,
      fullTranslation,
      paragraphPairs,
      questionAnalyses,
      longSentences,
      vocabHandout,
      writingAnalysis,
      deepAnalysis,
      hasRichData: Boolean(
        translation || fullTranslation || paragraphPairs.length ||
        questionAnalyses.length || longSentences.length ||
        vocabHandout.length || writingAnalysis
      )
    };
  }

  function isEnglishQuestion(q = {}, fallbackSubjectKey = '') {
    const subj = String(q.subjectKey || q.subject_key || q.subject || fallbackSubjectKey || '').toLowerCase();
    if (subj === 'en' || subj === 'english' || subj === '英语') return true;
    const study = parseEnglishStudyPayload(q);
    return study.hasRichData;
  }

  function renderEnUnitNoteButton(safeCtx, qId, unitType, unitId) {
    const saved = isEnglishUnitSaved(qId, unitType, unitId);
    return `<button type="button" class="en-unit-note-btn no-print${saved ? ' is-saved' : ''}" data-en-unit-save="${escapeHtml(safeCtx)}" data-unit-type="${escapeHtml(unitType)}" data-unit-id="${escapeHtml(unitId)}" aria-pressed="${saved ? 'true' : 'false'}">${saved ? '✓ 已收录' : '+ 笔记'}</button>`;
  }

  function renderEnglishStudyPanelHtml(q = {}, ctxKey = '', options = {}) {
    const study = parseEnglishStudyPayload(q);
    const qId = String(q.qId || q.q_id || ctxKey);
    const subj = String(q.subjectKey || q.subject_key || options.subjectKey || 'en').toLowerCase() || 'en';
    const answerText = String(q.answer || q.answer_text || '略').trim();
    const safeCtx = `${ctxKey}_${qId}`.replace(/[^a-zA-Z0-9_-]/g, '_');
    const title = String(options.title || q.manualNodeTitle || q.chapterTitle || '高考英语题组精讲笔记').trim();
    const canInstantAiEnrich = Boolean(qId && !qId.startsWith('seed_'));
    const isWriting = Boolean(study.writingAnalysis || /写作|读后续写/.test(String(q.questionType || '')) || /书面表达|读后续写|假定你是/.test(q.stem || q.stem_text || ''));
    const validTabs = isWriting ? ['writing', 'questions', 'trans', 'sentences', 'vocab'] : ['questions', 'trans', 'sentences', 'vocab'];
    const defaultTab = isWriting ? 'writing' : 'questions';
    const activeTab = validTabs.includes(options.activeTab) ? options.activeTab : defaultTab;

    const metaYear = study.meta?.year || q.meta?.year || '';
    const metaPaper = study.meta?.paperType || q.meta?.paperType || '';
    const metaCat = study.meta?.category || q.meta?.enCategory || q.questionType || '高考英语';
    const sourceMeta = {
      qId,
      year: metaYear,
      paperType: metaPaper,
      questionType: metaCat,
      title
    };

    enStudyRegistry.set(safeCtx, {
      qId,
      ctxKey,
      options: { ...options, title, subjectKey: subj },
      rawQuestion: q,
      subjectKey: subj,
      title,
      sourceMeta,
      study
    });

    const enrichBtnHtml = canInstantAiEnrich
      ? `<div class="no-print" style="margin-top:10px;"><button type="button" class="btn btn-primary btn-sm" data-en-enrich="${escapeHtml(safeCtx)}">✨ 立即 AI 生成全维度精讲与词汇微讲义</button></div>`
      : '';

    // 模块 1：逐题精析与解题技巧
    const qaCardsHtml = study.questionAnalyses.length
      ? study.questionAnalyses.map(qa => {
          const uid = qa.unitId || `q_${qa.no}`;
          return `
            <div class="en-unit-card" data-en-section="逐题精析·第${escapeHtml(qa.no)}题">
              <div class="en-unit-head">
                <div>
                  <span class="badge badge-navy">第 ${escapeHtml(qa.no)} 题</span>
                  <strong style="margin-left:6px; color:var(--green);">答案：${escapeHtml(qa.answer)}</strong>
                </div>
                ${renderEnUnitNoteButton(safeCtx, qId, 'question', uid)}
              </div>
              <div class="en-q-meta-row"><strong>📍 原文定位：</strong>${escapeHtml(qa.locate || '见对应段落语境线索')}</div>
              <div class="en-q-meta-row"><strong>✅ 深度推导：</strong>${escapeHtml(qa.analysis)}</div>
              ${qa.distractors ? `<div class="en-q-meta-row"><strong>❌ 干扰项排除：</strong>${escapeHtml(qa.distractors)}</div>` : ''}
              ${qa.strategy ? `<div class="en-q-meta-row" style="color:var(--primary);"><strong>🧭 命题策略与技巧：</strong>${escapeHtml(qa.strategy)}</div>` : ''}
            </div>
          `;
        }).join('')
      : '';

    const deepPaneHtml = `
      ${qaCardsHtml || ''}
      <div style="margin-top:${qaCardsHtml ? '10px' : '0'};">
        ${qaCardsHtml ? `<details><summary style="cursor:pointer; font-size:12.5px; font-weight:600; color:var(--primary);">展开原卷讲义全文与专项解题策略</summary>` : ''}
        <div style="margin-top:6px;"><strong>【参考答案】</strong><span style="white-space:pre-wrap;">${escapeHtml(answerText)}</span></div>
        <div style="margin-top:4px;">${renderQuestionExplanation(study.deepAnalysis || '略')}</div>
        ${qaCardsHtml ? `</details>` : ''}
        ${options.mappingHtml || ''}
      </div>
    `;

    // 模块 2：全文精准译文（支持 整篇译文 / 中英逐段对照 切换）
    const transMode = enUiPrefs.transMode === 'prose' ? 'prose' : 'bilingual';
    const pairsHtml = study.paragraphPairs.length
      ? study.paragraphPairs.map(p => `
          <div class="en-trans-pair-row">
            <div class="en-trans-pair-en"><span class="en-sent-num">${escapeHtml(p.no)}</span> ${escapeHtml(p.en)}</div>
            <div class="en-trans-pair-cn">${escapeHtml(p.cn)}</div>
          </div>
        `).join('')
      : `<div class="en-study-text-pre">${escapeHtml(study.translation || '暂无对照译文')}</div>`;
    const proseTransHtml = `<div class="en-study-text-pre" style="background:#fff; padding:10px 12px; border-radius:8px; border:1px solid #DCE5F0; line-height:1.8;">${escapeHtml(study.fullTranslation || study.translation || '暂无整篇译文')}</div>`;

    const transHtml = (study.translation || study.fullTranslation || study.paragraphPairs.length)
      ? `
        <div class="en-trans-mode-bar no-print" data-en-section="全文精准译文">
          <span style="font-size:12px; color:#475569;">支持整篇连贯阅读与中英逐句/逐段精准对照切换：</span>
          <div style="display:flex; gap:6px;">
            <button type="button" class="en-tool-btn${transMode === 'bilingual' ? ' active' : ''}" data-en-trans-mode="bilingual">⚖️ 中英逐段对照</button>
            <button type="button" class="en-tool-btn${transMode === 'prose' ? ' active' : ''}" data-en-trans-mode="prose">📄 整篇连贯译文</button>
          </div>
        </div>
        <div class="en-trans-bilingual${transMode === 'bilingual' ? '' : ' hidden'}" data-en-section="中英逐段对照">${pairsHtml}</div>
        <div class="en-trans-prose${transMode === 'prose' ? '' : ' hidden'}" data-en-section="整篇连贯译文">${proseTransHtml}</div>
      `
      : `
        <div style="font-size:12.5px; color:#64748B;">
          该条题目暂未附带全文译文；点击下方按钮即可由 AI 即时生成并保存。
          ${enrichBtnHtml}
        </div>
      `;

    // 模块 3：长难句结构拆解
    const sentencesHtml = study.longSentences.length
      ? study.longSentences.map((ls, idx) => {
          const uid = ls.unitId || `sent_${idx + 1}`;
          return `
            <div class="en-unit-card" data-en-section="长难句结构拆解·${escapeHtml(ls.no || String(idx + 1))}">
              <div class="en-unit-head">
                <span class="badge badge-navy">长难句 ${escapeHtml(ls.no || String(idx + 1))}</span>
                ${renderEnUnitNoteButton(safeCtx, qId, 'sentence', uid)}
              </div>
              <div class="en-sent-en">${escapeHtml(ls.sentence)}</div>
              <div class="en-sent-tag-row">
                <div class="en-sent-tag-box is-trunk"><strong>🌳 句子主干（主谓宾/主系表）：</strong>${escapeHtml(ls.trunk)}</div>
                <div class="en-sent-tag-box is-mod"><strong>🧩 从句/非谓语修饰成分：</strong>${escapeHtml(ls.modifiers)}</div>
                <div class="en-sent-tag-box is-tip"><strong>💡 核心语法点拨：</strong>${escapeHtml(ls.grammarTip)}</div>
                ${ls.translation ? `<div style="font-size:12.4px; color:#475569; padding-left:4px;"><strong>译文：</strong>${escapeHtml(ls.translation)}</div>` : ''}
              </div>
            </div>
          `;
        }).join('')
      : `<div style="font-size:12.5px; color:#64748B;">暂无独立长难句拆解条目，请先查看「逐题精析」标签页或点击下方按钮生成。${enrichBtnHtml}</div>`;

    // 模块 4：词汇微讲义（6 维度独立卡片 + 单个条目 + 笔记）
    const vocabGridHtml = study.vocabHandout.length
      ? `
        <div class="en-vocab-toolbar no-print">
          <span style="font-size:12px; color:#475569;">共提炼 <strong>${study.vocabHandout.length}</strong> 个考纲核心词条（6维：音标词性 · 词形派生 · 词根词缀 · 同义替换 · 熟词生义 · 易混辨析）</span>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-sm" data-en-save-checked="${escapeHtml(safeCtx)}">✓ 将勾选词条归并入笔记</button>
          </div>
        </div>
        <div class="vocab-handout-grid">
          ${study.vocabHandout.map((w, wIdx) => `
            <div class="vocab-word-card" data-en-section="词汇微讲义·${escapeHtml(w.word)}">
              <div class="vocab-word-head">
                <label class="vocab-word-check">
                  <input type="checkbox" class="en-vocab-chk" value="${wIdx}" checked>
                  <span>${escapeHtml(w.word)}</span>
                </label>
                ${renderEnUnitNoteButton(safeCtx, qId, 'vocab', w.word)}
              </div>
              <div class="vocab-word-dim"><strong>音标与词性义：</strong>${escapeHtml(w.phoneticPosMeaning)}</div>
              <div class="vocab-word-dim"><strong>词形变化/派生：</strong>${escapeHtml(w.wordFamily)}</div>
              <div class="vocab-word-dim"><strong>词根词缀助记：</strong>${escapeHtml(w.etymology)}</div>
              <div class="vocab-word-dim"><strong>同义替换词：</strong>${escapeHtml(w.synonyms)}</div>
              <div class="vocab-word-dim"><strong>熟词生义：</strong>${escapeHtml(w.polysemy)}</div>
              <div class="vocab-word-dim"><strong>易混词辨析：</strong>${escapeHtml(w.confusable)}</div>
            </div>
          `).join('')}
        </div>
      `
      : `
        <div style="font-size:12.5px; color:#64748B;">
          该条存量老题暂未生成结构化词汇微讲义卡片；点击下方按钮即可由 AI 秒级提炼并保存。
          ${enrichBtnHtml}
        </div>
      `;

    // 模块 5：写作专项解析（应用文 & 读后续写）
    let writingHtml = '';
    if (study.writingAnalysis) {
      const wa = study.writingAnalysis;
      const hlHtml = (wa.highlights || []).map((hl, idx) => {
        const uid = hl.unitId || `w_hl_${idx + 1}`;
        return `
          <div class="en-unit-card" data-en-section="写作亮点·${escapeHtml(hl.title || String(idx + 1))}">
            <div class="en-unit-head">
              <span class="badge badge-gold">✨ ${escapeHtml(hl.title || `亮点句型 #${idx + 1}`)}</span>
              ${renderEnUnitNoteButton(safeCtx, qId, 'writing', uid)}
            </div>
            <div class="en-sent-en">${escapeHtml(hl.sentence)}</div>
            ${hl.translation ? `<div class="en-q-meta-row"><strong>译文：</strong>${escapeHtml(hl.translation)}</div>` : ''}
            <div class="en-q-meta-row" style="color:var(--primary);"><strong>踩分点评：</strong>${escapeHtml(hl.analysis)}</div>
          </div>
        `;
      }).join('');

      const logicHtml = wa.continuationLogic
        ? `
          <div class="en-unit-card" data-en-section="读后续写双段衔接逻辑">
            <div class="en-unit-head">
              <span class="badge badge-navy">🔗 读后续写两段首句衔接与情节推进分析</span>
              ${renderEnUnitNoteButton(safeCtx, qId, 'writing', 'cont_logic')}
            </div>
            <div class="en-writing-logic-grid">
              <div class="en-writing-logic-box">
                <div style="font-weight:700; color:var(--primary); margin-bottom:4px;">Paragraph 1 首句破局：</div>
                <div style="font-style:italic; color:#0F172A; margin-bottom:4px;">“${escapeHtml(wa.continuationLogic.para1Lead)}”</div>
                <div>${escapeHtml(wa.continuationLogic.para1Flow)}</div>
              </div>
              <div class="en-writing-logic-box">
                <div style="font-weight:700; color:var(--primary); margin-bottom:4px;">Paragraph 2 首句升华：</div>
                <div style="font-style:italic; color:#0F172A; margin-bottom:4px;">“${escapeHtml(wa.continuationLogic.para2Lead)}”</div>
                <div>${escapeHtml(wa.continuationLogic.para2Flow)}</div>
              </div>
            </div>
          </div>
        `
        : '';

      writingHtml = `
        <div class="en-unit-card" data-en-section="写作审题破题">
          <div class="en-unit-head">
            <span class="badge badge-navy">🧭 审题破题思路与要点全览</span>
            ${renderEnUnitNoteButton(safeCtx, qId, 'writing', 'prompt_breakdown')}
          </div>
          <div class="en-study-text-pre" style="font-size:12.8px;">${escapeHtml(wa.promptBreakdown)}</div>
        </div>
        ${logicHtml}
        <div class="en-unit-card" data-en-section="高分范文及译文">
          <div class="en-unit-head">
            <span class="badge badge-green">🏆 第五档高分范文全文</span>
            ${renderEnUnitNoteButton(safeCtx, qId, 'writing', 'model_essay')}
          </div>
          <div class="en-study-text-pre" style="font-size:13.2px; color:#0F172A; line-height:1.75;">${escapeHtml(wa.modelEssay)}</div>
          ${wa.modelTranslation ? `
            <details style="margin-top:8px;">
              <summary style="cursor:pointer; font-size:12.2px; font-weight:600; color:var(--primary);">查看范文精准中文译文</summary>
              <div class="en-study-text-pre" style="margin-top:6px; padding:8px; background:#F8FAFC; border-radius:6px; font-size:12.5px;">${escapeHtml(wa.modelTranslation)}</div>
            </details>
          ` : ''}
        </div>
        ${hlHtml ? `<div style="font-weight:700; font-size:13px; color:var(--primary); margin:10px 0 6px;">✨ 亮点词汇与高级句型逐句拆解（支持单独收藏）</div>${hlHtml}` : ''}
      `;
    }

    const fullSaved = Boolean(enSavedNotesMap.get(qId)?.fullGroupSaved);

    return `
      <div class="en-study-box" data-en-ctx="${escapeHtml(safeCtx)}" data-en-qid="${escapeHtml(qId)}">
        <div class="en-study-top-bar no-print">
          <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
            ${metaYear ? `<span class="badge badge-navy">${escapeHtml(metaYear)}年</span>` : ''}
            ${metaPaper ? `<span class="badge badge-gold">${escapeHtml(metaPaper)}</span>` : ''}
            <span class="badge badge-green">${escapeHtml(metaCat)}</span>
            <span style="font-size:11.5px; color:var(--muted);">💡 可直接拖选下方任意解析文字触发「📌 摘录到笔记」</span>
          </div>
          <button type="button" class="btn ${fullSaved ? 'btn-accent' : 'btn-primary'} btn-sm" data-en-save-all="${escapeHtml(safeCtx)}">${fullSaved ? '✓ 整题已入笔记' : '📥 全部加入笔记'}</button>
        </div>
        <div class="en-study-tabs no-print">
          ${isWriting ? `<button type="button" class="en-study-tab-btn${activeTab === 'writing' ? ' active' : ''}" data-en-tab="writing">✍️ 写作专项解析</button>` : ''}
          <button type="button" class="en-study-tab-btn${activeTab === 'questions' ? ' active' : ''}" data-en-tab="questions">🎯 逐题精析与技巧${study.questionAnalyses.length ? ` (${study.questionAnalyses.length})` : ''}</button>
          <button type="button" class="en-study-tab-btn${activeTab === 'trans' ? ' active' : ''}" data-en-tab="trans">📖 全文精准译文</button>
          <button type="button" class="en-study-tab-btn${activeTab === 'sentences' ? ' active' : ''}" data-en-tab="sentences">🔬 长难句拆解${study.longSentences.length ? ` (${study.longSentences.length})` : ''}</button>
          <button type="button" class="en-study-tab-btn${activeTab === 'vocab' ? ' active' : ''}" data-en-tab="vocab">🗂️ 词汇微讲义${study.vocabHandout.length ? ` (${study.vocabHandout.length})` : ''}</button>
        </div>
        ${isWriting ? `<div class="en-study-pane${activeTab === 'writing' ? '' : ' hidden'}" data-en-pane="writing">${writingHtml}</div>` : ''}
        <div class="en-study-pane${activeTab === 'questions' ? '' : ' hidden'}" data-en-pane="questions">${deepPaneHtml}</div>
        <div class="en-study-pane${activeTab === 'trans' ? '' : ' hidden'}" data-en-pane="trans">${transHtml}</div>
        <div class="en-study-pane${activeTab === 'sentences' ? '' : ' hidden'}" data-en-pane="sentences">${sentencesHtml}</div>
        <div class="en-study-pane${activeTab === 'vocab' ? '' : ' hidden'}" data-en-pane="vocab">${vocabGridHtml}</div>
      </div>
    `;
  }

  function parseEnglishPassageGroup(rawStem = '') {
    const s = String(rawStem || '').replace(/\r\n/g, '\n').trim();
    if (!s || /假定你是|写一篇|书面表达|读后续写|续写两段|一分钟演讲/.test(s)) return null;

    // 1. 提取开头中文导语提示
    const lines = s.split('\n');
    let lead = '';
    let bodyStartIdx = 0;
    if (lines[0] && /^(?:阅读下列短文|阅读下面短文|第二节|第三部分)/.test(lines[0].trim())) {
      lead = lines[0].trim();
      bodyStartIdx = 1;
    }
    const body = lines.slice(bodyStartIdx).join('\n').trim();

    // 2. 检测七选五（含 ___36___ 类空格 + A~G 备选句）
    const sevenPoolMatch = body.match(/\n\s*A\.\s+[\s\S]+?\n\s*G\.\s+[^\n]+/);
    if (sevenPoolMatch && /_{2,}\d{1,2}_{2,}/.test(body.slice(0, sevenPoolMatch.index))) {
      const passage = body.slice(0, sevenPoolMatch.index).trim();
      const poolBlock = body.slice(sevenPoolMatch.index).trim();
      const poolOpts = poolBlock.split(/\n(?=[A-G]\.\s+)/).map(x => x.trim()).filter(Boolean);
      const blankNos = [...new Set([...passage.matchAll(/_{2,}(\d{1,2})_{2,}/g)].map(m => m[1]))];
      return {
        kind: 'seven_of_five',
        kindLabel: `七选五（${blankNos.length} 空）`,
        lead,
        passage,
        extraPool: poolOpts,
        subQuestions: blankNos.map(no => ({
          no,
          prompt: `第 ${no} 空：结合空前空后词汇复现、代词指代与句间逻辑选择最佳句`,
          options: poolOpts.map(o => o.slice(0, 1).trim())
        }))
      };
    }

    // 3. 检测阅读理解（21. What... + A/B/C/D）或完形填空（41. A. xxx B. xxx C. xxx D. xxx）
    const subMatch = body.match(/(?:^|\n)\s*(\d{1,2})\.\s+(?=[A-Z])/);
    if (subMatch && subMatch.index > 160) {
      const passage = body.slice(0, subMatch.index).trim();
      const qBlock = body.slice(subMatch.index).trim();
      const chunks = qBlock.split(/\n(?=\d{1,2}\.\s+)/).map(x => x.trim()).filter(Boolean);
      const subQuestions = [];
      for (const ch of chunks) {
        const m = ch.match(/^(\d{1,2})\.\s+([\s\S]+)$/);
        if (!m) continue;
        const no = m[1];
        const rest = m[2].trim();
        const optSplit = rest.split(/(?:\n|\s+)(?=[A-D]\.\s+)/);
        const hasLineOpts = optSplit.filter(x => /^[A-D]\.\s+/.test(x)).length === 4;
        if (hasLineOpts) {
          const promptPart = /^[A-D]\.\s+/.test(optSplit[0]) ? `第 ${no} 空（完形语义与搭配选择）` : optSplit[0].trim();
          const opts = optSplit.filter(x => /^[A-D]\.\s+/.test(x));
          subQuestions.push({ no, prompt: promptPart, options: opts });
        } else {
          const inlineOpts = rest.split(/\s+(?=[B-D]\.\s+)/);
          const firstA = inlineOpts[0]?.match(/^([\s\S]*?)\s+(A\.\s+[\s\S]+)$/);
          if (firstA && inlineOpts.length >= 4) {
            subQuestions.push({
              no,
              prompt: firstA[1].trim() || `第 ${no} 空`,
              options: [firstA[2].trim(), ...inlineOpts.slice(1).map(x => x.trim())]
            });
          } else {
            subQuestions.push({ no, prompt: rest, options: [] });
          }
        }
      }
      if (subQuestions.length >= 2) {
        const isCloze = subQuestions.length >= 8 && subQuestions[0].prompt.startsWith('第 ');
        return {
          kind: isCloze ? 'cloze' : 'reading',
          kindLabel: isCloze ? `完形填空（${subQuestions.length} 空）` : `阅读理解（${subQuestions.length} 题）`,
          lead,
          passage,
          extraPool: [],
          subQuestions
        };
      }
    }

    // 4. 检测语法填空（无选项的多空短文 ___56___ (word)）
    const gfMatches = [...body.matchAll(/_{2,}(\d{1,2})_{2,}(?:\s*\(([^)]+)\))?/g)];
    if (gfMatches.length >= 4) {
      return {
        kind: 'grammar_fill',
        kindLabel: `语法填空（${gfMatches.length} 空）`,
        lead,
        passage: body,
        extraPool: [],
        subQuestions: gfMatches.map(m => ({
          no: m[1],
          hintWord: m[2] || '',
          prompt: m[2]
            ? `第 ${m[1]} 空【提示词：${m[2]}】— 词性转换、时态语态或非谓语形式`
            : `第 ${m[1]} 空【无提示词】— 冠词、介词、代词、连词或从句引导词`,
          options: []
        }))
      };
    }

    return null;
  }

  function highlightEnglishPassageHtml(text = '', answersMap = {}) {
    const lines = String(text || '').replace(/\r\n/g, '\n').split('\n');
    const blocks = [];
    let paraNo = 0;

    const formatLineBlanks = rawLine => escapeHtml(rawLine).replace(/_{2,}(\d{1,2})_{2,}/g, (_, no) => {
      const userVal = String(answersMap?.[no] || '').trim();
      const chipText = userVal ? `(${no}) ${escapeHtml(userVal)}` : `(${no}) ______`;
      return `<span class="en-blank-chip${userVal ? ' is-filled' : ''}" data-en-blank-chip="${escapeHtml(no)}">${chipText}</span>`;
    });

    for (let i = 0; i < lines.length; i++) {
      const cur = lines[i].trim();
      if (!cur) continue;
      const next = (lines[i + 1] || '').trim();
      if (cur.startsWith('|') && cur.includes('|') && /^\|?(?:\s*:?-{2,}:?\s*\|)+/.test(next)) {
        const tblLines = [lines[i], lines[i + 1]];
        i += 2;
        while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().includes('|')) {
          tblLines.push(lines[i]);
          i += 1;
        }
        i -= 1;
        blocks.push(renderMarkdownTableHtml(tblLines));
        continue;
      }
      paraNo += 1;
      blocks.push(`<div class="en-para-block"><span class="en-para-badge">Para ${paraNo}</span>${formatLineBlanks(cur)}</div>`);
    }
    return blocks.join('');
  }

  function parseEnglishExpectedAnswers(answerText = '') {
    const map = {};
    const s = String(answerText || '').trim();
    for (const m of s.matchAll(/(\d{1,2})\s*[.．:：]\s*([A-Za-z][A-Za-z\s/'’-]{0,30}?)(?=\s+\d{1,2}\s*[.．:：]|$)/g)) {
      map[m[1]] = m[2].trim();
    }
    for (const m of s.matchAll(/(\d{1,2})\s*[-–]\s*(\d{1,2})\s+([A-Da-d]{3,6})/g)) {
      const start = Number(m[1]);
      const letters = m[3].toUpperCase();
      for (let i = 0; i < letters.length; i++) {
        map[String(start + i)] = letters[i];
      }
    }
    return map;
  }

  function matchEnglishSubqAnswer(kind, userAns, expectedAns) {
    const u = String(userAns || '').trim();
    const exp = String(expectedAns || '').trim();
    if (!u || !exp) return false;
    if (kind === 'grammar_fill') {
      const norm = v => v.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
      const variants = exp.split('/').map(norm).filter(Boolean);
      return variants.includes(norm(u));
    }
    return u.slice(0, 1).toUpperCase() === exp.slice(0, 1).toUpperCase();
  }

  function renderEnglishStemHtml(q = {}, ctxKey = '', { safeSvg = '', imgHtml = '', fallbackOptsHtml = '', isExamStemClass = false } = {}) {
    const rawStem = String(q.stem || q.stem_text || '').trim();
    const parsed = parseEnglishPassageGroup(rawStem);
    const qId = String(q.qId || q.q_id || ctxKey);
    const metaYear = q.meta?.year || q.enStudy?.meta?.year || '';
    const metaPaper = q.meta?.paperType || q.enStudy?.meta?.paperType || '';

    if (!parsed) {
      const isWriting = /写作|读后续写/.test(String(q.questionType || '')) || /假定你是|写一篇|书面表达|读后续写|续写两段|一分钟演讲/.test(rawStem);
      if (isWriting) {
        const wId = `enwrite_${ctxKey}_${qId}`.replace(/[^a-zA-Z0-9_-]/g, '_');
        const highlightedStem = escapeHtml(rawStem).replace(/(Paragraph\s*[12]\s*[:：][^\n]+)/gi, '<strong style="color:var(--primary); background:#EFF6FF; padding:1px 5px; border-radius:4px;">$1</strong>');
        return `
          <div class="en-writing-card" id="${escapeHtml(wId)}">
            <div class="en-passage-head" style="margin-bottom:8px;">
              <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                <span class="badge badge-navy">${/读后续写/.test(rawStem) ? '读后续写' : '应用文写作'}</span>
                ${metaYear ? `<span class="badge badge-gold">${escapeHtml(metaYear)} · ${escapeHtml(metaPaper)}</span>` : ''}
              </div>
            </div>
            <div style="font-size:13.5px; line-height:1.72; white-space:pre-wrap; color:#0F172A;">${highlightedStem}</div>
            ${safeSvg ? `<div class="exam-q-svg">${safeSvg}</div>` : ''}
            ${imgHtml}
            <div class="no-print" style="margin-top:10px;">
              <textarea class="en-writing-draft" placeholder="可在此草拟作答思路、段落提纲或英文正文（提交自评后自动展开范文与亮点解析）..."></textarea>
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-top:8px;">
                <label style="font-size:12px; color:#475569; display:flex; align-items:center; gap:6px;">
                  自评档位：
                  <select class="select" style="padding:3px 8px; font-size:12px; width:auto;">
                    <option value="第五档">第五档（高分冲刺）</option>
                    <option value="第四档">第四档（良好达标）</option>
                    <option value="第三档">第三档（基础及格）</option>
                  </select>
                </label>
                <button type="button" class="btn btn-primary btn-sm" data-en-writing-reveal="1">✅ 查看范文与写作专项解析</button>
              </div>
            </div>
          </div>
        `;
      }
      const cls = isExamStemClass ? 'exam-q-stem' : '';
      const style = isExamStemClass ? '' : 'font-size:13.5px; line-height:1.68; white-space:pre-wrap;';
      return `
        <div class="${cls}" style="${style}">${escapeHtml(rawStem)}</div>
        ${safeSvg ? `<div class="exam-q-svg">${safeSvg}</div>` : ''}
        ${imgHtml}
        ${fallbackOptsHtml}
      `;
    }

    const splitId = `ensplit_${ctxKey}_${qId}`.replace(/[^a-zA-Z0-9_-]/g, '_');
    const expectedMap = parseEnglishExpectedAnswers(q.answer || q.answer_text || '');
    const pState = enPracticeAnswersMap.get(splitId) || { answers: {}, submitted: false };
    enPracticeAnswersMap.set(splitId, pState);
    enPassageRegistry.set(splitId, {
      splitId,
      qId,
      kind: parsed.kind,
      subQuestions: parsed.subQuestions,
      expectedMap
    });

    const poolHtml = parsed.extraPool.length
      ? `
        <div class="en-seven-pool">
          <div class="en-seven-pool-title">📌 七选五备选句（A–G · 原文固定对照）</div>
          ${parsed.extraPool.map(line => `<div class="en-seven-opt">${escapeHtml(line)}</div>`).join('')}
        </div>
      `
      : '';

    const answeredCount = parsed.subQuestions.filter(sq => String(pState.answers[sq.no] || '').trim()).length;
    const pillsHtml = `
      <div class="en-subq-pills no-print" role="tablist" aria-label="小题切换">
        <button type="button" class="en-subq-pill active" data-en-subq-tab="all" data-en-split="${escapeHtml(splitId)}">全部 (${parsed.subQuestions.length})</button>
        ${parsed.subQuestions.map(sq => `<button type="button" class="en-subq-pill" data-en-subq-tab="${escapeHtml(sq.no)}" data-en-split="${escapeHtml(splitId)}">第${escapeHtml(sq.no)}题</button>`).join('')}
        <span style="margin-left:auto; font-size:11.5px; color:var(--muted); align-self:center;" data-en-progress="${escapeHtml(splitId)}">已作答 ${answeredCount}/${parsed.subQuestions.length}</span>
      </div>
    `;

    const subCardsHtml = parsed.subQuestions.map(sq => {
      const userVal = pState.answers[sq.no] || '';
      const expVal = expectedMap[sq.no] || '';
      const graded = pState.submitted && expVal;
      const isOk = graded ? matchEnglishSubqAnswer(parsed.kind, userVal, expVal) : false;

      let interactiveHtml = '';
      if (parsed.kind === 'seven_of_five') {
        interactiveHtml = `
          <div class="en-seven-choice-bar no-print">
            ${sq.options.map(letter => {
              const sel = userVal.toUpperCase() === letter;
              let cls = sel ? ' selected' : '';
              if (graded) {
                if (letter === expVal.toUpperCase()) cls = ' is-correct';
                else if (sel && !isOk) cls = ' is-wrong';
              }
              return `<button type="button" class="en-seven-pill-btn${cls}" data-en-choice="${escapeHtml(splitId)}" data-qno="${escapeHtml(sq.no)}" data-val="${escapeHtml(letter)}">${escapeHtml(letter)}</button>`;
            }).join('')}
          </div>
        `;
      } else if (parsed.kind === 'grammar_fill') {
        const inpCls = graded ? (isOk ? ' is-correct' : ' is-wrong') : '';
        interactiveHtml = `
          <div class="en-gf-input-row no-print">
            <input type="text" class="en-gf-input${inpCls}" data-en-gf-input="${escapeHtml(splitId)}" data-qno="${escapeHtml(sq.no)}" value="${escapeHtml(userVal)}" placeholder="输入第 ${escapeHtml(sq.no)} 空答案...">
            ${sq.hintWord ? `<span class="badge badge-gold">提示词：${escapeHtml(sq.hintWord)}</span>` : '<span class="badge badge-navy">无提示词</span>'}
          </div>
        `;
      } else if (sq.options.length) {
        interactiveHtml = `
          <div class="en-subq-opts">
            ${sq.options.map(opt => {
              const optLetter = opt.trim().slice(0, 1).toUpperCase();
              const sel = userVal.toUpperCase() === optLetter;
              let cls = sel ? ' selected' : '';
              if (graded) {
                if (optLetter === expVal.toUpperCase()) cls = ' is-correct';
                else if (sel && !isOk) cls = ' is-wrong';
              }
              return `<button type="button" class="en-opt-choice${cls}" data-en-choice="${escapeHtml(splitId)}" data-qno="${escapeHtml(sq.no)}" data-val="${escapeHtml(optLetter)}">${escapeHtml(opt)}</button>`;
            }).join('')}
          </div>
        `;
      }

      const feedbackHtml = graded
        ? `<div class="en-subq-feedback ${isOk ? 'ok' : 'bad'}">${isOk ? '✓ 回答正确' : `✗ 回答有误（标准答案：${escapeHtml(expVal)}）`}</div>`
        : '';

      return `
        <div class="en-subq-card" data-en-subq-item="${escapeHtml(sq.no)}">
          <div class="en-subq-prompt"><span class="en-subq-no">${escapeHtml(sq.no)}</span><span>${escapeHtml(sq.prompt)}</span></div>
          ${interactiveHtml}
          ${feedbackHtml}
        </div>
      `;
    }).join('');

    let scoreBannerHtml = '';
    if (pState.submitted && Object.keys(expectedMap).length) {
      const totalQ = parsed.subQuestions.length;
      const rightQ = parsed.subQuestions.filter(sq => matchEnglishSubqAnswer(parsed.kind, pState.answers[sq.no], expectedMap[sq.no])).length;
      const pct = totalQ ? Math.round((rightQ / totalQ) * 100) : 0;
      scoreBannerHtml = `<div class="en-score-banner">🎯 本题组判分结果：答对 <strong>${rightQ} / ${totalQ}</strong> 题（正确率 ${pct}%）· 已自动展开下方全维度深度解析</div>`;
    }

    const fontCls = `en-font-${enUiPrefs.fontSize || 'md'}${enUiPrefs.showParaNums ? '' : ' hide-para-nums'}`;

    return `
      <div class="en-passage-split" id="${escapeHtml(splitId)}">
        <div class="en-passage-pane">
          <div class="en-passage-head">
            <div style="display:flex; gap:5px; align-items:center; flex-wrap:wrap;">
              <span class="badge badge-navy">${escapeHtml(parsed.kindLabel)}</span>
              ${metaYear ? `<span class="badge badge-gold">${escapeHtml(metaYear)} · ${escapeHtml(metaPaper)}</span>` : ''}
            </div>
            <div class="en-passage-tools no-print">
              <button type="button" class="en-tool-btn${enUiPrefs.fontSize === 'sm' ? ' active' : ''}" data-en-font="sm" title="较小字号">A-</button>
              <button type="button" class="en-tool-btn${enUiPrefs.fontSize === 'md' ? ' active' : ''}" data-en-font="md" title="标准字号">A</button>
              <button type="button" class="en-tool-btn${enUiPrefs.fontSize === 'lg' ? ' active' : ''}" data-en-font="lg" title="大字号">A+</button>
              <button type="button" class="en-tool-btn${enUiPrefs.showParaNums ? ' active' : ''}" data-en-toggle-para="1" title="显示/隐藏段落标号">¶ 标号</button>
              <button type="button" class="en-tool-btn en-mobile-collapse-btn" data-en-toggle-collapse="1">📖 收起原文</button>
            </div>
          </div>
          <div class="en-passage-body-wrap">
            ${parsed.lead ? `<div class="en-passage-lead">${escapeHtml(parsed.lead)}</div>` : ''}
            <div class="en-passage-text ${fontCls}">${highlightEnglishPassageHtml(parsed.passage, pState.answers)}</div>
            ${safeSvg ? `<div class="exam-q-svg" style="margin-top:10px;">${safeSvg}</div>` : ''}
            ${imgHtml}
            ${poolHtml}
          </div>
        </div>
        <div class="en-subq-pane">
          ${pillsHtml}
          <div class="en-subq-list">${subCardsHtml}</div>
          <div class="en-submit-bar no-print">
            <span style="font-size:12px; color:var(--muted);">整题组连续作答，提交后自动判分并解锁全维度深度解析</span>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <button type="button" class="btn btn-outline btn-sm" data-en-reset="${escapeHtml(splitId)}">🔄 重做</button>
              <button type="button" class="btn btn-primary btn-sm" data-en-submit="${escapeHtml(splitId)}">✅ 提交作答并看解析</button>
            </div>
          </div>
          ${scoreBannerHtml}
        </div>
      </div>
    `;
  }

  async function enrichSingleEnglishQuestion(ctxKey, triggerBtn) {
    const entry = enStudyRegistry.get(ctxKey);
    if (!entry || !entry.qId) return;
    const box = triggerBtn?.closest('.en-study-box');
    const activePane = box?.querySelector('.en-study-pane:not(.hidden)')?.dataset?.enPane || 'vocab';
    const prevText = triggerBtn ? triggerBtn.textContent : '';
    if (triggerBtn) {
      triggerBtn.disabled = true;
      triggerBtn.textContent = '⏳ AI 正在生成本篇译文与核心词汇微讲义...';
    }
    try {
      const res = await apiFetch('/api/v1/english/enrich-question', {
        method: 'POST',
        body: JSON.stringify({ qId: entry.qId })
      });
      if (!res.enStudy) throw new Error('未能获取到有效的英语精讲数据结构');
      const q = entry.rawQuestion || {};
      q.enStudy = res.enStudy;
      q.en_study_json = JSON.stringify(res.enStudy);
      if (res.analysis) {
        if ('analysis_text' in q) q.analysis_text = res.analysis;
        if ('analysis' in q || !('analysis_text' in q)) q.analysis = res.analysis;
      }
      if (box) {
        const tmp = document.createElement('div');
        tmp.innerHTML = renderEnglishStudyPanelHtml(q, entry.ctxKey, {
          ...(entry.options || {}),
          activeTab: activePane
        }).trim();
        const nextBox = tmp.firstElementChild;
        if (nextBox) box.replaceWith(nextBox);
      }
    } catch (err) {
      alert(`AI 即时生成失败：${err.message}`);
      if (triggerBtn) {
        triggerBtn.textContent = prevText;
        triggerBtn.disabled = false;
      }
    }
  }

  function buildFullGroupNotePayload(entry) {
    const study = entry.study || {};
    const qItems = (study.questionAnalyses || []).map(qa => ({
      unitId: qa.unitId || `q_${qa.no}`,
      no: qa.no,
      answer: qa.answer,
      locate: qa.locate,
      analysis: qa.analysis,
      distractors: qa.distractors,
      strategy: qa.strategy
    }));
    const sItems = (study.longSentences || []).map((ls, idx) => ({
      unitId: ls.unitId || `sent_${idx + 1}`,
      no: ls.no,
      sentence: ls.sentence,
      trunk: ls.trunk,
      modifiers: ls.modifiers,
      grammarTip: ls.grammarTip,
      translation: ls.translation
    }));
    const wItems = [];
    if (study.writingAnalysis) {
      const wa = study.writingAnalysis;
      if (wa.promptBreakdown) {
        wItems.push({ unitId: 'prompt_breakdown', kind: '审题破题', title: '审题破题思路', sentence: wa.promptBreakdown, analysis: '' });
      }
      if (wa.modelEssay) {
        wItems.push({ unitId: 'model_essay', kind: '高分范文', title: '第五档高分范文', sentence: wa.modelEssay, translation: wa.modelTranslation || '', analysis: '' });
      }
      if (wa.continuationLogic) {
        wItems.push({
          unitId: 'cont_logic',
          kind: '续写衔接',
          title: '读后续写两段首句衔接逻辑',
          sentence: `${wa.continuationLogic.para1Lead}\n${wa.continuationLogic.para2Lead}`,
          analysis: `${wa.continuationLogic.para1Flow}\n${wa.continuationLogic.para2Flow}`
        });
      }
      (wa.highlights || []).forEach((hl, idx) => {
        wItems.push({
          unitId: hl.unitId || `w_hl_${idx + 1}`,
          kind: hl.kind || '范文亮点',
          title: hl.title || `亮点句型 #${idx + 1}`,
          sentence: hl.sentence,
          translation: hl.translation || '',
          analysis: hl.analysis || ''
        });
      });
    }
    return {
      sourceMeta: entry.sourceMeta || {},
      items: study.vocabHandout || [],
      questionItems: qItems,
      sentenceItems: sItems,
      writingItems: wItems,
      translation: study.translation || '',
      fullTranslation: study.fullTranslation || ''
    };
  }

  function findUnitDataInEntry(entry, unitType, unitId) {
    const study = entry?.study || {};
    if (unitType === 'vocab') {
      return (study.vocabHandout || []).find(w => String(w.word || '').toLowerCase() === String(unitId || '').toLowerCase()) || null;
    }
    if (unitType === 'question') {
      return (study.questionAnalyses || []).find(qa => String(qa.unitId || `q_${qa.no}`) === String(unitId)) || null;
    }
    if (unitType === 'sentence') {
      return (study.longSentences || []).find((ls, idx) => String(ls.unitId || `sent_${idx + 1}`) === String(unitId)) || null;
    }
    if (unitType === 'writing' && study.writingAnalysis) {
      const wa = study.writingAnalysis;
      if (unitId === 'prompt_breakdown') {
        return { unitId, kind: '审题破题', title: '审题破题思路', sentence: wa.promptBreakdown, analysis: '' };
      }
      if (unitId === 'model_essay') {
        return { unitId, kind: '高分范文', title: '第五档高分范文', sentence: wa.modelEssay, translation: wa.modelTranslation || '', analysis: '' };
      }
      if (unitId === 'cont_logic' && wa.continuationLogic) {
        return {
          unitId,
          kind: '续写衔接',
          title: '读后续写两段首句衔接逻辑',
          sentence: `${wa.continuationLogic.para1Lead}\n${wa.continuationLogic.para2Lead}`,
          analysis: `${wa.continuationLogic.para1Flow}\n${wa.continuationLogic.para2Flow}`
        };
      }
      return (wa.highlights || []).find((hl, idx) => String(hl.unitId || `w_hl_${idx + 1}`) === String(unitId)) || null;
    }
    return null;
  }

  async function toggleEnglishUnitNote(ctxKey, unitType, unitId, triggerBtn) {
    const entry = enStudyRegistry.get(ctxKey);
    if (!entry) return;
    const unitData = findUnitDataInEntry(entry, unitType, unitId);
    if (!unitData) return;
    const sm = entry.sourceMeta || {};
    const groupTitle = [sm.year ? `${sm.year}年` : '', sm.paperType, sm.questionType].filter(Boolean).join(' · ') || entry.title;
    if (triggerBtn) triggerBtn.disabled = true;
    try {
      const res = await apiFetch('/api/notes/save', {
        method: 'POST',
        body: JSON.stringify({
          studentId: getActiveStudentId(),
          subject: 'en',
          sourceQuestionId: entry.qId,
          noteType: 'en_group_note',
          mode: 'toggle',
          unitType,
          unitData,
          title: groupTitle,
          sourceMeta: sm
        })
      });
      if (res.deletedCard) {
        enSavedNotesMap.delete(entry.qId);
      } else if (res.content) {
        applySavedContentToIndex(entry.qId, res.content, res.noteId);
      }
      refreshEnglishNoteButtonsInDom(entry.qId);
      showEnToast(res.removed ? '已从该题组笔记中取消收录' : '✓ 已收录并归并至题组笔记');
      if (!$('viewStudyNotes')?.classList.contains('hidden')) loadStudyNotes();
    } catch (err) {
      alert(`笔记操作失败：${err.message}`);
    } finally {
      if (triggerBtn) triggerBtn.disabled = false;
    }
  }

  async function saveEnglishExcerptNote(ctxKey, text, sectionLabel = '') {
    const entry = enStudyRegistry.get(ctxKey);
    if (!entry || !text) return;
    const sm = entry.sourceMeta || {};
    const sourceTag = [sm.year ? `${sm.year}年` : '', sm.paperType, sm.questionType].filter(Boolean).join(' · ') || entry.title;
    try {
      const res = await apiFetch('/api/notes/save', {
        method: 'POST',
        body: JSON.stringify({
          studentId: getActiveStudentId(),
          subject: 'en',
          sourceQuestionId: entry.qId,
          noteType: 'en_group_note',
          mode: 'add',
          unitType: 'excerpt',
          unitData: {
            unitId: `ex_${Date.now().toString(36)}`,
            text,
            sourceTag,
            sectionLabel
          },
          title: sourceTag,
          sourceMeta: sm
        })
      });
      if (res.content) applySavedContentToIndex(entry.qId, res.content, res.noteId);
      showEnToast(res.duplicate ? '📌 该划词片段已在当前题组笔记中' : `📌 已摘录并归并到《${sourceTag}》笔记卡`);
      if (!$('viewStudyNotes')?.classList.contains('hidden')) loadStudyNotes();
    } catch (err) {
      alert(`划词摘录失败：${err.message}`);
    }
  }

  async function saveEnglishVocabNote(ctxKey, selectedIndices, triggerBtn, saveFullPassage = false) {
    const entry = enStudyRegistry.get(ctxKey);
    if (!entry) return;
    const sm = entry.sourceMeta || {};
    const groupTitle = [sm.year ? `${sm.year}年` : '', sm.paperType, sm.questionType].filter(Boolean).join(' · ') || entry.title;
    const allVocab = Array.isArray(entry.study?.vocabHandout) ? entry.study.vocabHandout : [];
    const items = saveFullPassage ? allVocab : selectedIndices.map(i => allVocab[i]).filter(Boolean);
    if (!saveFullPassage && !items.length) {
      alert('请先至少勾选 1 个词汇词条再存入学习笔记。');
      return;
    }

    const prevText = triggerBtn ? triggerBtn.textContent : '';
    if (triggerBtn) {
      triggerBtn.disabled = true;
      triggerBtn.textContent = '⏳ 归并存入中...';
    }
    try {
      const contentJson = saveFullPassage
        ? buildFullGroupNotePayload(entry)
        : { sourceMeta: sm, items };
      const res = await apiFetch('/api/notes/save', {
        method: 'POST',
        body: JSON.stringify({
          studentId: getActiveStudentId(),
          subject: entry.subjectKey || 'en',
          sourceQuestionId: entry.qId,
          noteType: 'en_group_note',
          mode: saveFullPassage ? 'save_all' : 'add',
          saveFullPassage,
          title: groupTitle,
          sourceMeta: sm,
          contentJson
        })
      });
      if (res.content) applySavedContentToIndex(entry.qId, res.content, res.noteId);
      refreshEnglishNoteButtonsInDom(entry.qId);
      showEnToast(res.message || '✓ 已归并存入学习笔记');
      if (triggerBtn) {
        if (!saveFullPassage) {
          triggerBtn.textContent = res.duplicate ? '✓ 已在笔记中' : '✓ 已归并存入';
          setTimeout(() => {
            triggerBtn.textContent = prevText;
            triggerBtn.disabled = false;
          }, 1800);
        } else {
          triggerBtn.disabled = false;
        }
      }
      if (!res.duplicate && !$('viewStudyNotes')?.classList.contains('hidden')) {
        loadStudyNotes();
      }
    } catch (err) {
      alert(`存入学习笔记失败：${err.message}`);
      if (triggerBtn) {
        triggerBtn.textContent = prevText;
        triggerBtn.disabled = false;
      }
    }
  }

  async function initStudyNotesView() {
    await loadStudyNotes();
  }

  async function loadStudyNotes() {
    const body = $('studyNotesListBody');
    if (!body) return;
    if (!accessCode) {
      body.innerHTML = '<div class="notice-box warn">请先验证访问授权码后查看您的云端学习笔记。</div>';
      return;
    }
    body.innerHTML = '<div class="notice-box info">正在从云端拉取您的学习笔记...</div>';
    try {
      const subject = $('notesSubjectFilter')?.value || 'all';
      const sort = $('notesSortFilter')?.value || 'newest';
      const keyword = ($('notesKeywordInput')?.value || '').trim();
      const qs = new URLSearchParams({
        studentId: getActiveStudentId(),
        subject,
        noteType: $('notesTypeFilter')?.value || 'all',
        sort,
        keyword,
        limit: '60'
      });
      const res = await apiFetch(`/api/notes/list?${qs.toString()}`);
      studyNotesState.notes = res.notes || [];
      renderStudyNotes();
    } catch (err) {
      body.innerHTML = `<div class="notice-box warn">加载学习笔记失败：${escapeHtml(err.message)}</div>`;
    }
  }

  function renderStudyNotes() {
    const body = $('studyNotesListBody');
    if (!body) return;
    const isQuiz = Boolean(studyNotesState.quizMode);
    body.classList.toggle('quiz-masked', isQuiz);
    const quizBar = $('notesQuizSummaryBar');
    if (quizBar) quizBar.classList.toggle('hidden', !isQuiz);
    const quizBtn = $('notesToggleQuizBtn');
    if (quizBtn) {
      quizBtn.textContent = isQuiz ? '👁️ 退出盲测' : '🙈 开启盲测自查';
      quizBtn.classList.toggle('btn-primary', isQuiz);
      quizBtn.classList.toggle('btn-outline', !isQuiz);
    }

    const notes = studyNotesState.notes || [];
    if (!notes.length) {
      body.innerHTML = $('notesTypeFilter')?.value === 'wrong_question'
        ? '<div class="notice-box info">暂无匹配的错题。可在高中历史、政治、地理、英语题目旁点击「加入错题本」。</div>'
        : '<div class="notice-box info">暂无匹配的学习笔记。可在题目详情中收藏英语词条、政治/历史/地理考点知识卡。</div>';
      return;
    }

    body.innerHTML = notes.map(n => {
      const isWrongQuestion = n.noteType === 'wrong_question';
      if (n.noteType === 'math_master_note' || n.content?.mathMasterNote) {
        const mn = n.content?.mathMasterNote || {};
        const noteMarkdown = String(mn.noteMarkdown || '').trim();
        const noteBodyHtml = noteMarkdown
          ? `<div class="quiz-mask-target">${renderMathTextBlock(noteMarkdown)}</div>`
          : `
            <div class="quiz-mask-target">
              ${mn.coreModel ? `<div class="math-note-row"><strong>【核心模型】</strong>${renderExplanationInlineText(mn.coreModel)}</div>` : ''}
              ${mn.goldenFormulas ? `<div class="math-note-row"><strong>【黄金公式/通法】</strong>${renderExplanationInlineText(mn.goldenFormulas)}</div>` : ''}
              ${mn.pitfallMnemonic ? `<div class="math-note-row"><strong>【考场避坑口诀】</strong>${renderExplanationInlineText(mn.pitfallMnemonic)}</div>` : ''}
            </div>
          `;
        return `
          <article class="study-note-card math-note-card" data-note-id="${escapeHtml(n.id)}">
            <div class="study-note-card-head">
              <div>
                <div style="font-weight:700; font-size:15px; color:var(--primary);">📒 ${escapeHtml(n.title || mn.noteTitle || '高中数学名师微笔记')}</div>
                <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:4px; align-items:center;">
                  <span class="badge badge-navy">数学</span>
                  <span class="badge badge-gold">名师微笔记</span>
                  ${mn.primaryNodeId ? `<button type="button" class="math-related-node-btn is-compact no-print" data-open-node-bank="${escapeHtml(mn.primaryNodeId)}">🎯 ${escapeHtml(mn.primaryNodeLabel || '查看原考点题库')} →</button>` : ''}
                  <span style="font-size:11.5px; color:var(--muted);">收藏于 ${escapeHtml(String(n.createdAt || '').slice(0, 16).replace('T', ' '))}</span>
                </div>
              </div>
              <div style="display:flex; gap:6px;" class="no-print">
                ${isQuiz ? '<button type="button" class="btn btn-outline btn-sm" data-note-reveal-word="1">👁️ 揭晓卡片要点</button>' : ''}
                <button type="button" class="btn btn-outline btn-sm" style="color:var(--red); border-color:#E7B8B8;" data-note-delete="${escapeHtml(n.id)}">🗑️ 删除</button>
              </div>
            </div>
            <div class="vocab-word-card math-master-note-card" style="margin-top:6px;">
              <div class="math-master-note-body">${noteBodyHtml}</div>
            </div>
          </article>
        `;
      }
      if (n.noteType === 'hist_card' || n.content?.histStudy || n.noteType === 'politics_card' || n.content?.politicsStudy || n.noteType === 'geo_card' || isWrongQuestion) {
        const hStudy = n.content?.histStudy || {};
        const pStudy = n.content?.politicsStudy ? parsePoliticsStudyPayload({ politicsStudy: n.content.politicsStudy }) : null;
        const hasQuestion = isWrongQuestion || n.noteType === 'geo_card';
        const isPolCard = !hasQuestion && Boolean(pStudy && pStudy.hasRichData);
        let cardInnerHtml = '';
        if (hasQuestion) {
          const study = n.content?.questionStudy || n.content?.geoStudy || {};
          cardInnerHtml = `
            <div class="geo-note-question">${escapeHtml(study.stem || '')}</div>
            ${study.diagramSvg ? `<div class="exam-q-img-wrap"><img class="exam-q-img" alt="试题示意图" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(study.diagramSvg)}"></div>` : ''}
            ${renderQuestionImageHtml(study.imageUrl)}
            ${Array.isArray(study.options) ? study.options.map(o => `<div>${escapeHtml(o)}</div>`).join('') : ''}
            <div class="geo-note-solution">${isQuiz ? '' : savedQuestionSolution(study)}</div>
          `;
        } else if (isPolCard) {
          const { sec1Html, sec2Html, sec3Html, sec4Html, sec5Html } = renderPoliticsBodySectionsHtml(pStudy, { quizMode: isQuiz });
          cardInnerHtml = sec1Html + sec2Html + sec3Html + sec4Html + (sec5Html || '');
        } else {
          const { timelineHtml, coreHtml, traceHtml, stickyHtml } = renderHistoryBodySectionsHtml(hStudy, { quizMode: isQuiz });
          cardInnerHtml = coreHtml + timelineHtml + traceHtml + stickyHtml;
        }
        const subjMap = { geo: '地理', hist: '历史', politics: '政治', en: '英语' };
        const subjectLabel = subjMap[n.subject] || SUBJECT_SHORT_CN[n.subject] || '综合';
        return `
          <article class="study-note-card" data-note-id="${escapeHtml(n.id)}">
            <div class="study-note-card-head">
              <div>
                <div style="font-weight:700; font-size:15px; color:var(--primary);">${escapeHtml(n.title || subjectLabel + '考点知识卡')}</div>
                <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:4px; align-items:center;">
                  <span class="badge badge-navy">${subjectLabel}</span>
                  ${isWrongQuestion ? '<span class="badge badge-gold">错题本</span>' : ''}
                  ${hStudy.reasoningType ? `<span class="badge badge-gold">🧭 ${escapeHtml(hStudy.reasoningType)}</span>` : ''}
                  ${pStudy?.problemBreaking?.module ? `<span class="badge badge-gold">📘 ${escapeHtml(pStudy.problemBreaking.module)}</span>` : ''}
                  <span style="font-size:11.5px; color:var(--muted);">收藏于 ${escapeHtml(String(n.createdAt || '').slice(0, 16).replace('T', ' '))}</span>
                </div>
              </div>
              <div style="display:flex; gap:6px;" class="no-print">
                ${isQuiz ? '<button type="button" class="btn btn-outline btn-sm" data-note-reveal-word="1">👁️ 揭晓卡片要点</button>' : ''}
                <button type="button" class="btn btn-outline btn-sm" style="color:var(--red); border-color:#E7B8B8;" data-note-delete="${escapeHtml(n.id)}">${isWrongQuestion ? '移出错题本' : '🗑️ 删除'}</button>
              </div>
            </div>
            <div class="vocab-word-card" style="border-left:none; padding:0; border:none;">
              <div class="hist-study-body" style="padding:0;">
                ${cardInnerHtml}
              </div>
            </div>
          </article>
        `;
      }

      const items = Array.isArray(n.content?.items) ? n.content.items : [];
      const questionItems = Array.isArray(n.content?.questionItems) ? n.content.questionItems : [];
      const sentenceItems = Array.isArray(n.content?.sentenceItems) ? n.content.sentenceItems : [];
      const writingItems = Array.isArray(n.content?.writingItems) ? n.content.writingItems : [];
      const excerptItems = Array.isArray(n.content?.excerptItems) ? n.content.excerptItems : [];
      const translation = String(n.content?.fullTranslation || n.content?.translation || '').trim();
      const sm = (n.content?.sourceMeta && typeof n.content.sourceMeta === 'object') ? n.content.sourceMeta : {};
      const subjLabel = SUBJECT_SHORT_CN[n.subject] || n.subject || '英语';
      const totalParts = items.length + questionItems.length + sentenceItems.length + writingItems.length + excerptItems.length;
      const typeLabel = n.content?.fullGroupSaved ? '整题组全维度笔记' : (n.noteType === 'en_group_note' ? '题组归并笔记' : (n.noteType === 'vocab_passage' ? '整篇微讲义' : '精选词集'));

      const excerptsHtml = excerptItems.length
        ? `
          <div class="en-note-group-section">
            <div class="en-note-group-title">📌 划词摘录片段（${excerptItems.length}）</div>
            ${excerptItems.map(ex => `
              <div class="en-excerpt-quote">
                ${ex.sectionLabel ? `<div style="font-size:11.5px; color:#8A621B; font-weight:600; margin-bottom:2px;">出处：${escapeHtml(ex.sourceTag || n.title)} · ${escapeHtml(ex.sectionLabel)}</div>` : ''}
                <div>“<span class="quiz-mask-target">${escapeHtml(ex.text)}</span>”</div>
              </div>
            `).join('')}
          </div>
        `
        : '';

      const qItemsHtml = questionItems.length
        ? `
          <div class="en-note-group-section">
            <div class="en-note-group-title">🎯 逐题精析收藏（${questionItems.length}）</div>
            ${questionItems.map(qa => `
              <div class="en-unit-card">
                <div class="en-unit-head">
                  <strong>第 ${escapeHtml(qa.no)} 题 · 答案：<span class="quiz-mask-target">${escapeHtml(qa.answer)}</span></strong>
                  ${isQuiz ? '<button type="button" class="btn btn-outline btn-sm no-print" style="padding:1px 7px; font-size:11px;" data-note-reveal-word="1">👁️ 核对</button>' : ''}
                </div>
                ${qa.locate ? `<div class="en-q-meta-row"><strong>📍 原文定位：</strong><span class="quiz-mask-target">${escapeHtml(qa.locate)}</span></div>` : ''}
                <div class="en-q-meta-row"><strong>✅ 深度推导：</strong><span class="quiz-mask-target">${escapeHtml(qa.analysis)}</span></div>
                ${qa.distractors ? `<div class="en-q-meta-row"><strong>❌ 干扰项排除：</strong><span class="quiz-mask-target">${escapeHtml(qa.distractors)}</span></div>` : ''}
              </div>
            `).join('')}
          </div>
        `
        : '';

      const sentItemsHtml = sentenceItems.length
        ? `
          <div class="en-note-group-section">
            <div class="en-note-group-title">🔬 长难句结构拆解（${sentenceItems.length}）</div>
            ${sentenceItems.map(ls => `
              <div class="en-unit-card">
                <div class="en-sent-en">${escapeHtml(ls.no || '')} ${escapeHtml(ls.sentence)}</div>
                <div class="en-sent-tag-row">
                  <div class="en-sent-tag-box is-trunk"><strong>🌳 主干：</strong><span class="quiz-mask-target">${escapeHtml(ls.trunk)}</span></div>
                  <div class="en-sent-tag-box is-mod"><strong>🧩 修饰成分：</strong><span class="quiz-mask-target">${escapeHtml(ls.modifiers)}</span></div>
                  ${ls.grammarTip ? `<div class="en-sent-tag-box is-tip"><strong>💡 语法点拨：</strong><span class="quiz-mask-target">${escapeHtml(ls.grammarTip)}</span></div>` : ''}
                  ${ls.translation ? `<div style="font-size:12.2px; color:#475569;"><strong>译文：</strong><span class="quiz-mask-target">${escapeHtml(ls.translation)}</span></div>` : ''}
                </div>
              </div>
            `).join('')}
          </div>
        `
        : '';

      const writingItemsHtml = writingItems.length
        ? `
          <div class="en-note-group-section">
            <div class="en-note-group-title">✍️ 写作亮点句型与范文思路（${writingItems.length}）</div>
            ${writingItems.map(wi => `
              <div class="en-unit-card">
                <div style="font-weight:700; font-size:12.8px; color:var(--primary); margin-bottom:4px;">${escapeHtml(wi.title || wi.kind || '写作亮点')}</div>
                <div class="en-sent-en" style="white-space:pre-wrap;">${escapeHtml(wi.sentence)}</div>
                ${wi.translation ? `<div class="en-q-meta-row"><strong>译文：</strong><span class="quiz-mask-target">${escapeHtml(wi.translation)}</span></div>` : ''}
                ${wi.analysis ? `<div class="en-q-meta-row"><strong>点评：</strong><span class="quiz-mask-target">${escapeHtml(wi.analysis)}</span></div>` : ''}
              </div>
            `).join('')}
          </div>
        `
        : '';

      const cardsHtml = items.map(w => `
        <div class="vocab-word-card">
          <div class="vocab-word-head">
            <strong style="font-size:14.5px; color:var(--primary);">${escapeHtml(w.word)}</strong>
            ${isQuiz ? '<button type="button" class="btn btn-outline btn-sm no-print" style="padding:1px 7px; font-size:11px;" data-note-reveal-word="1">👁️ 核对</button>' : ''}
          </div>
          <div class="vocab-word-dim"><strong>音标与词性义：</strong><span class="quiz-mask-target">${escapeHtml(w.phoneticPosMeaning || '')}</span></div>
          <div class="vocab-word-dim"><strong>词形变化/派生：</strong><span class="quiz-mask-target">${escapeHtml(w.wordFamily || '')}</span></div>
          ${w.etymology ? `<div class="vocab-word-dim"><strong>词根词缀助记：</strong><span class="quiz-mask-target">${escapeHtml(w.etymology)}</span></div>` : ''}
          <div class="vocab-word-dim"><strong>同义替换：</strong><span class="quiz-mask-target">${escapeHtml(w.synonyms || '')}</span></div>
          ${w.polysemy ? `<div class="vocab-word-dim"><strong>熟词生义：</strong><span class="quiz-mask-target">${escapeHtml(w.polysemy)}</span></div>` : ''}
          <div class="vocab-word-dim"><strong>易混词辨析：</strong><span class="quiz-mask-target">${escapeHtml(w.confusable || '')}</span></div>
        </div>
      `).join('');

      return `
        <article class="study-note-card" data-note-id="${escapeHtml(n.id)}">
          <div class="study-note-card-head">
            <div>
              <div style="font-weight:700; font-size:15px; color:var(--primary);">${escapeHtml(n.title || '学习笔记')}</div>
              <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:4px; align-items:center;">
                <span class="badge badge-navy">${escapeHtml(subjLabel)}</span>
                ${sm.year ? `<span class="badge badge-navy">${escapeHtml(sm.year)}年</span>` : ''}
                ${sm.paperType ? `<span class="badge badge-gold">${escapeHtml(sm.paperType)}</span>` : ''}
                <span class="badge badge-gold">${escapeHtml(typeLabel)} · 共 ${totalParts} 项</span>
                <span style="font-size:11.5px; color:var(--muted);">更新于 ${escapeHtml(String(n.createdAt || '').slice(0, 16).replace('T', ' '))}</span>
              </div>
            </div>
            <button type="button" class="btn btn-outline btn-sm no-print" style="color:var(--red); border-color:#E7B8B8;" data-note-delete="${escapeHtml(n.id)}">🗑️ 删除</button>
          </div>
          ${translation ? `
            <details style="margin-bottom:10px;">
              <summary style="cursor:pointer; font-size:12.5px; font-weight:600; color:var(--primary);">📖 展开全文精准译文</summary>
              <div class="en-study-text-pre" style="margin-top:6px; padding:8px 10px; background:#F8FAFC; border-radius:6px; font-size:12.5px;">${escapeHtml(translation)}</div>
            </details>
          ` : ''}
          ${excerptsHtml}
          ${qItemsHtml}
          ${sentItemsHtml}
          ${writingItemsHtml}
          ${items.length ? `
            <div class="en-note-group-section" style="margin-top:${(excerptsHtml || qItemsHtml || sentItemsHtml || writingItemsHtml) ? '12px' : '0'}; border-top:${(excerptsHtml || qItemsHtml || sentItemsHtml || writingItemsHtml) ? '1px dashed #CBD5E1' : 'none'}; padding-top:${(excerptsHtml || qItemsHtml || sentItemsHtml || writingItemsHtml) ? '10px' : '0'};">
              <div class="en-note-group-title">🗂️ 核心词汇微讲义（${items.length} 词）</div>
              <div class="vocab-handout-grid">${cardsHtml}</div>
            </div>
          ` : ''}
        </article>
      `;
    }).join('');
    renderMathInContainer(body);
  }

  const SUBJECT_SHORT_CN = {
    cn: '语文', math: '数学', en: '英语', phys: '物理', chem: '化学',
    politics: '道法/政治', bio: '生物', hist: '历史', geo: '地理'
  };

  function formatManualQuestionLabel({
    seq = 1,
    stage = 'senior',
    subjectKey = 'math',
    gradeLabel = '',
    subjectLabel = '',
    chapterTitle = '',
    manualNodeTitle = ''
  }) {
    const stg = gradeLabel || (stage === 'junior' ? '初中' : '高中');
    const subj = subjectLabel
      || bootstrap?.catalog?.[stage]?.[subjectKey]?.label
      || SUBJECT_SHORT_CN[subjectKey]
      || '学科';
    const nodeText = [chapterTitle, manualNodeTitle].filter(Boolean).join(' · ') || '综合题型';
    return `#${seq} · ${stg} · ${subj} · 《考点过关手册》${nodeText}`;
  }

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadSavedState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return deepClone(DEFAULT_STATE);
      const parsed = JSON.parse(raw);
      return {
        ...deepClone(DEFAULT_STATE),
        ...parsed,
        profile: { ...DEFAULT_STATE.profile, ...(parsed.profile || {}) },
        thresholds: { ...DEFAULT_STATE.thresholds, ...(parsed.thresholds || {}) }
      };
    } catch (_) {
      return deepClone(DEFAULT_STATE);
    }
  }

  function saveState(triggerCloud = true) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) { /* ignore quota errors */ }
    if (triggerCloud && accessCode && bootstrap?.d1Enabled && state.wizardDone) {
      scheduleCloudSync();
    }
  }

  function setCloudBadge(text, ok = true) {
    const el = $('cloudSyncStatusBadge');
    if (!el) return;
    el.textContent = text;
    el.style.color = ok ? '#DDF3E6' : '#FDE68A';
  }

  function scheduleCloudSync() {
    if (cloudSyncTimer) clearTimeout(cloudSyncTimer);
    setCloudBadge('待同步...');
    cloudSyncTimer = setTimeout(() => {
      syncToCloudNow(true);
    }, 1500);
  }

  async function loadCloudStudentsList() {
    const sel = $('cloudStudentSelect');
    if (!sel || !accessCode) return;
    try {
      const res = await apiFetch('/api/v1/cloud/students');
      if (!res.d1Enabled) {
        setCloudBadge('本地存储模式', false);
        return;
      }
      const list = res.students || [];
      const currentOption = state.studentId ? '' : '<option value="">当前本地新建学员（未上云）</option>';
      const opts = list.map(s =>
        `<option value="${escapeHtml(s.student_id)}">${escapeHtml(s.display_alias)} · ${escapeHtml(s.grade_label)} (${escapeHtml(s.province || '')})</option>`
      ).join('');
      sel.innerHTML = currentOption + opts || '<option value="">暂无云端学员，建档后自动上云</option>';
      if (state.studentId && list.some(s => s.student_id === state.studentId)) {
        sel.value = state.studentId;
      }
      setCloudBadge(`云端 ${list.length} 档案`);
    } catch (_) {
      setCloudBadge('云端离线', false);
    }
  }

  async function syncToCloudNow(silent = false) {
    if (!accessCode || !bootstrap?.d1Enabled) {
      if (!silent) alert('当前环境未启用 Cloudflare D1 云端数据库，仅保留在本地浏览器。');
      return;
    }
    if (!state.studentId) {
      state.studentId = 'stu_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
    }
    setCloudBadge('同步中...');
    try {
      const res = await apiFetch('/api/v1/cloud/student/save', {
        method: 'POST',
        body: JSON.stringify({
          studentId: state.studentId,
          workspace: state
        })
      });
      state.studentId = res.studentId;
      saveState(false);
      await loadCloudStudentsList();
      setCloudBadge('已云端同步 ✓');
      if (!silent) alert(`档案已安全保存至 Cloudflare D1 云端数据库！\n学员编号：${res.studentId}\n已同步过关节点：${res.progressCount} 项，考分记录：${res.scoresCount} 条。`);
    } catch (err) {
      setCloudBadge('同步失败', false);
      if (!silent) alert(`云端保存失败：${err.message}`);
    }
  }

  async function switchCloudStudent(studentId) {
    if (!studentId) return;
    setCloudBadge('拉取中...');
    try {
      const res = await apiFetch(`/api/v1/cloud/student?studentId=${encodeURIComponent(studentId)}`);
      if (!res?.workspace) throw new Error('云端返回档案为空');
      const keepRole = state.role;
      state = {
        ...deepClone(DEFAULT_STATE),
        ...res.workspace,
        role: keepRole,
        studentId: res.studentId,
        profile: { ...DEFAULT_STATE.profile, ...(res.workspace.profile || {}) },
        thresholds: { ...DEFAULT_STATE.thresholds, ...(res.workspace.thresholds || {}) }
      };
      openChapterIds.clear();
      saveState(false);
      enterMainWorkspace(true);
      setCloudBadge('已切换云端档案 ✓');
      window.MingshiDownloads?.refreshList({ silent: true });
    } catch (err) {
      setCloudBadge('切换失败', false);
      alert(`读取云端档案失败：${err.message}`);
    }
  }

  function createNewStudentArchive() {
    const keepRole = state.role;
    state = {
      ...deepClone(DEFAULT_STATE),
      role: keepRole,
      studentId: 'stu_' + Date.now().toString(36),
      wizardDone: false,
      wizardStep: 1
    };
    openChapterIds.clear();
    saveState(false);
    enterMainWorkspace(true);
    window.MingshiDownloads?.refreshList({ silent: true });
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function splitExplanationSections(value) {
    const {
      cleanStudentExplanation,
      splitExplanationMath,
      SENIOR_GEO_HEADINGS = [],
      SENIOR_EN_HEADINGS = [],
      SENIOR_EN_PART_HEADERS = []
    } = window.MingshiExplanation;
    const KNOWN_HEADINGS = new Set([...SENIOR_GEO_HEADINGS, ...SENIOR_EN_HEADINGS, ...SENIOR_EN_PART_HEADERS]);
    const text = cleanStudentExplanation(value);
    const sections = [];
    let title = '';
    let bodyStart = 0;
    let offset = 0;
    for (const part of splitExplanationMath(text)) {
      if (!part.isMath) {
        for (const match of part.text.matchAll(/\*\*(【[^【】\r\n]+】)\*\*|(【[^【】\r\n]+】)/g)) {
          const label = match[1] || match[2];
          const index = offset + match.index;
          const lineStart = text.lastIndexOf('\n', index - 1) + 1;
          // A bracketed reference in ordinary prose is not a new heading.
          if (!match[1] && !KNOWN_HEADINGS.has(label) && text.slice(lineStart, index).trim()) continue;
          const body = text.slice(bodyStart, index).trim();
          if (title || body) sections.push({ title, body });
          title = label.slice(1, -1);
          bodyStart = index + match[0].length;
        }
      }
      offset += part.text.length;
    }
    sections.push({ title, body: text.slice(bodyStart).trim() });
    return sections;
  }

  function renderInlineItalics(escapedOrPlain) {
    const s = escapeHtml(escapedOrPlain);
    return s.replace(/(^|[\s(（【"'“‘>])\*(\S(?:[^*\r\n]*?\S)?)\*(?=$|[\s.,;:!?)）】"'”’<，。；：！？、])/g, '$1<em>$2</em>');
  }

  function renderExplanationInlineText(text) {
    const html = [];
    let opening = -1;
    for (const part of window.MingshiExplanation.splitExplanationMath(text)) {
      if (part.isMath) {
        html.push(escapeHtml(part.text));
        continue;
      }
      for (const token of part.text.split(/(\*\*)/)) {
        if (token !== '**') {
          html.push(renderInlineItalics(token));
        } else if (opening === -1) {
          opening = html.length;
          html.push('**');
        } else {
          html[opening] = '<strong>';
          html.push('</strong>');
          opening = -1;
        }
      }
    }
    return html.join('').replace(/(^|\n)([①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳㉑㉒㉓㉔㉕㉖㉗㉘㉙㉚])(\s*)/g, '$1<span class="en-sent-num">$2</span> ');
  }

  function splitMarkdownTableRow(line) {
    return String(line || '').trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
  }

  function renderMarkdownTableHtml(tableLines) {
    const headerCells = splitMarkdownTableRow(tableLines[0]);
    const bodyRows = tableLines.slice(2).map(splitMarkdownTableRow).filter(r => r.some(Boolean));
    return `
      <div class="en-vocab-table-wrap">
        <table class="en-vocab-md-table">
          <thead><tr>${headerCells.map(c => `<th>${renderExplanationInlineText(c)}</th>`).join('')}</tr></thead>
          <tbody>
            ${bodyRows.map(row => `<tr>${headerCells.map((_, idx) => `<td>${renderExplanationInlineText(row[idx] || '')}</td>`).join('')}</tr>`).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderExplanationBody(text) {
    const lines = String(text || '').replace(/\r\n/g, '\n').split('\n');
    const blocks = [];
    let proseBuf = [];
    const flushProse = () => {
      const joined = proseBuf.join('\n').trim();
      proseBuf = [];
      if (joined) blocks.push(`<p class="explanation-body">${renderExplanationInlineText(joined)}</p>`);
    };

    for (let i = 0; i < lines.length; i++) {
      const cur = lines[i].trim();
      const next = (lines[i + 1] || '').trim();
      const isTableHead = cur.startsWith('|') && cur.includes('|') && /^\|?(?:\s*:?-{2,}:?\s*\|)+/.test(next);
      if (isTableHead) {
        flushProse();
        const tblLines = [lines[i], lines[i + 1]];
        i += 2;
        while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().includes('|')) {
          tblLines.push(lines[i]);
          i += 1;
        }
        i -= 1;
        blocks.push(renderMarkdownTableHtml(tblLines));
      } else {
        proseBuf.push(lines[i]);
      }
    }
    flushProse();
    return blocks.join('');
  }

  function resolveEnglishDimensionForTitle(title = '') {
    const dims = window.MingshiExplanation?.SENIOR_EN_DIMENSIONS || [];
    const bracketed = `【${title}】`;
    for (const dim of dims) {
      if (dim.headings.includes(bracketed)) return dim;
    }
    return null;
  }

  function renderQuestionExplanation(value) {
    const sections = splitExplanationSections(value);
    const partHeaderSet = new Set(window.MingshiExplanation?.SENIOR_EN_PART_HEADERS || []);
    const dimIcons = { part1: '📋', part2: '📖', grammar: '📐', vocab: '📚', skill: '🎯' };
    let lastEnDim = '';
    return '<div class="question-explanation">' + sections.map(({ title, body }) => {
      const cleanTitle = String(title || '').replace(/^[✅📌🧭📐📚🎯📋📖]+/, '').trim();
      if (cleanTitle && partHeaderSet.has(`【${cleanTitle}】`) && !body) {
        return '';
      }
      const dim = cleanTitle ? resolveEnglishDimensionForTitle(cleanTitle) : null;
      let dimBanner = '';
      if (dim && dim.key !== lastEnDim) {
        lastEnDim = dim.key;
        dimBanner = `<div class="en-dim-banner en-dim-${dim.key}">${dimIcons[dim.key] || '📘'} ${escapeHtml(dim.label)}</div>`;
      }
      const modCls = dim ? ` explanation-module en-dim-module-${dim.key}` : ' explanation-module';
      const headCls = dim ? ` explanation-heading en-dim-heading-${dim.key}` : ' explanation-heading';
      const bodyHtml = body ? renderExplanationBody(body) : '';
      if (!title) return bodyHtml;
      return `${dimBanner}<section class="${modCls}"><h4 class="${headCls}">${escapeHtml(title)}</h4>${bodyHtml}</section>`;
    }).join('') + '</div>';
  }

  function explanationForCanvas(value) {
    const container = document.createElement('div');
    container.innerHTML = renderQuestionExplanation(value);
    return Array.from(container.querySelectorAll('h4, p'), element => element.textContent).join('\n');
  }

  function sanitizeSafeSvg(rawSvg) {
    const s = String(rawSvg || '').trim();
    if (!s.startsWith('<svg')) return '';
    return s
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  }

  // ==================== 版权锁 2 & 3：水印叠加 + 禁右键/禁复制 ====================
  function installAntiTheftLocks() {
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="380" height="240">
        <g transform="rotate(-24 190 120)">
          <text x="16" y="128" font-family="PingFang SC, Microsoft YaHei, sans-serif"
            font-size="14" font-weight="700" fill="#1B365D" fill-opacity="0.72">
            ${WATERMARK_TEXT}
          </text>
        </g>
      </svg>
    `.trim();
    const overlay = $('watermarkOverlay');
    if (overlay) {
      overlay.style.backgroundImage = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}")`;
    }

    const isProtectedTarget = target => {
      if (!target || typeof target.closest !== 'function') return false;
      if (['INPUT', 'TEXTAREA', 'SELECT', 'OPTION'].includes(target.tagName)) return false;
      if (target.closest('.en-study-box') || target.closest('.en-selection-popover')) return false;
      return Boolean(target.closest('.anti-theft-protected'));
    };

    document.addEventListener('contextmenu', e => {
      if (isProtectedTarget(e.target)) e.preventDefault();
    });
    document.addEventListener('copy', e => {
      if (isProtectedTarget(e.target)) e.preventDefault();
    });
    document.addEventListener('cut', e => {
      if (isProtectedTarget(e.target)) e.preventDefault();
    });
    document.addEventListener('selectstart', e => {
      if (isProtectedTarget(e.target)) e.preventDefault();
    });
  }

  // ==================== API 请求封装 ====================
  async function apiFetch(path, options = {}) {
    const headers = new Headers(options.headers || {});
    if (accessCode) headers.set('X-Paper-Access-Code', accessCode);
    if (options.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    const res = await fetch(path, { ...options, headers });
    let data = {};
    try {
      data = await res.json();
    } catch (_) {
      data = {};
    }
    if (!res.ok) {
      const err = new Error(data.message || data.error || `HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  // ==================== 版权锁 1：鉴权与启动加载 ====================
  async function checkAuthStatus() {
    const localBox = $('localPreviewNotice');
    const fillBtn = $('fillLocalCodeBtn');

    try {
      const status = await apiFetch('/api/v1/auth/status');
      if (status.localPreviewAllowed && status.localPreviewCodeHint) {
        localBox.textContent = `检测到本地调试模式且未设定 .dev.vars 访问码，本地预览访问码为：${status.localPreviewCodeHint}`;
        localBox.classList.remove('hidden');
        fillBtn.classList.remove('hidden');
        fillBtn.dataset.hint = status.localPreviewCodeHint;
      }

      if (accessCode) {
        const savedRole = sessionStorage.getItem(SESSION_ROLE_KEY) || state.role || 'student';
        await unlockAndBootstrap(accessCode, savedRole, true);
      }
    } catch (_) {
      localBox.textContent = '未检测到 Cloudflare Worker 后端接口（若您正在使用纯静态预览服务器，请改用 npx wrangler dev 启动完整本地环境或访问 mrxu.uk）。';
      localBox.classList.remove('hidden');
    }
  }

  async function unlockAndBootstrap(code, role, silent = false) {
    const errBox = $('authErrorBox');
    errBox.classList.add('hidden');
    if (!code) {
      if (!silent) {
        errBox.textContent = '请输入授权访问码。';
        errBox.classList.remove('hidden');
      }
      return;
    }

    accessCode = code.trim();
    try {
      const verified = await apiFetch('/api/v1/auth/verify', {
        method: 'POST',
        body: JSON.stringify({ accessCode, role })
      });
      canSwitchAdmin = Boolean(verified.canSwitchAdmin || verified.accessRole === 'admin');
      sessionStorage.setItem(SESSION_CODE_KEY, accessCode);
      sessionStorage.setItem(SESSION_CAN_ADMIN_KEY, canSwitchAdmin ? '1' : '0');
      const nextRole = canSwitchAdmin && (verified.role === 'admin' || role === 'admin') ? 'admin' : 'student';
      sessionStorage.setItem(SESSION_ROLE_KEY, nextRole);
      state.role = nextRole;
      if (!canSwitchAdmin && state.activeView === 'viewAdminConsole') {
        state.activeView = 'viewStep1';
      }

      bootstrap = await apiFetch('/api/v1/bootstrap');
      if (bootstrap.thresholds && !localStorage.getItem(STORAGE_KEY)) {
        state.thresholds = { ...bootstrap.thresholds };
      }

      saveState();
      enterMainWorkspace();
    } catch (err) {
      accessCode = '';
      canSwitchAdmin = false;
      sessionStorage.removeItem(SESSION_CODE_KEY);
      sessionStorage.removeItem(SESSION_CAN_ADMIN_KEY);
      if (!silent) {
        errBox.textContent = err.message || '授权码验证失败，请核对后重试。';
        errBox.classList.remove('hidden');
      }
    }
  }

  function lockApplication() {
    accessCode = '';
    canSwitchAdmin = false;
    bootstrap = null;
    sessionStorage.removeItem(SESSION_CODE_KEY);
    sessionStorage.removeItem(SESSION_ROLE_KEY);
    sessionStorage.removeItem(SESSION_CAN_ADMIN_KEY);
    closeD1Drilldown();
    $('authGate').classList.add('hidden');
    $('homeCockpitOuterWrap')?.classList.remove('hidden');
    $('artSprintWorkbench')?.classList.add('hidden');
    $('mainApp').classList.add('hidden');
    $('headerControls').classList.add('hidden');
    $('openAuthModalBtn')?.classList.remove('hidden');
    $('guestModeHeaderBadge')?.classList.remove('hidden');
    $('watermarkOverlay').classList.add('hidden');
    $('accessCodeInput').value = '';
    if (typeof window.refreshHomeOverallCockpit === 'function') {
      window.refreshHomeOverallCockpit();
    }
  }

  function enterMainWorkspace(skipCloudList = false) {
    $('authGate').classList.add('hidden');
    $('homeCockpitOuterWrap')?.classList.add('hidden');
    $('authModalBackdrop')?.classList.add('hidden');
    $('artSprintWorkbench')?.classList.add('hidden');
    $('mainApp').classList.remove('hidden');
    $('headerControls').classList.remove('hidden');
    $('openAuthModalBtn')?.classList.add('hidden');
    $('guestModeHeaderBadge')?.classList.add('hidden');
    $('watermarkOverlay').classList.remove('hidden');

    syncRoleUI();
    initWizardFromState();
    populatePaperSubjectHints();

    if (!state.wizardDone) {
      openWizard(false);
      renderStep1Tasks();
    } else {
      $('wizardSection').classList.add('hidden');
      $('mainNavBar').classList.remove('hidden');
      switchMainView(state.activeView || 'viewStep1');
    }
    updateHeaderPill();
    loadWalletSummary();
    try {
      const refParam = new URLSearchParams(window.location.search).get('ref');
      if (refParam && $('bindFriendCodeInput') && !$('bindFriendCodeInput').value) {
        $('bindFriendCodeInput').value = refParam.toUpperCase();
      }
    } catch (_) { /* ignore */ }
    if (!skipCloudList) loadCloudStudentsList();
    if (typeof window.refreshHomeOverallCockpit === 'function') {
      window.refreshHomeOverallCockpit();
    }
  }

  function syncRoleUI() {
    if (!canSwitchAdmin && state.role === 'admin') {
      state.role = 'student';
      sessionStorage.setItem(SESSION_ROLE_KEY, 'student');
    }
    const isAdmin = canSwitchAdmin && state.role === 'admin';
    if ($('roleSwitchGroup')) $('roleSwitchGroup').classList.toggle('hidden', !canSwitchAdmin);
    if ($('navAdminConsole')) $('navAdminConsole').classList.toggle('hidden', !canSwitchAdmin);
    $('roleStudentBtn').classList.toggle('active', !isAdmin);
    $('roleAdminBtn').classList.toggle('active', isAdmin);
    $('roleAdminBtn').classList.toggle('hidden', !canSwitchAdmin);
    $('adminThresholdPanel').classList.toggle('hidden', !isAdmin);
    $('adminRefreshCutoffsBtn').classList.toggle('hidden', !isAdmin);
    $('adminEditCommentaryBtn').classList.toggle('hidden', !isAdmin);
    if (!isAdmin) {
      $('adminCommentaryPanel').classList.add('hidden');
      closeD1Drilldown();
    }

    $('thRedRateInput').value = Math.round((state.thresholds.redErrorRate ?? 0.4) * 100);
    $('thConsecutiveWrongInput').value = state.thresholds.redConsecutiveWrong ?? 2;
    $('thYellowRateInput').value = Math.round((state.thresholds.yellowErrorRate ?? 0.15) * 100);
  }

  function updateHeaderPill() {
    const p = state.profile;
    const targetText = p.enrollmentCategory === 'graduation_sprint'
      ? `${p.province}${p.city ? '·' + p.city : ''} | 目标 ${p.targetCutoffScore}分`
      : `非毕业成长 · ${p.targetDifficulty}/${p.targetMasteryLevel}`;
    const rhythm = p.studyRhythm === 'full_time' ? '全脱产每日' : `非脱产${p.customCycleDays || 7}天周期`;
    $('activeProfilePill').textContent = `${p.studentName || '学员'} · ${p.grade} · ${targetText} · ${rhythm}`;
  }

  // ==================== 模块 1：入学建档向导（地区精准匹配 + 目标倒推） ====================
  function openWizard(canClose = true) {
    $('wizardSection').classList.remove('hidden');
    $('closeWizardBtn').classList.toggle('hidden', !canClose && !state.wizardDone);
    setWizardStep(1);
  }

  function setWizardStep(step) {
    state.wizardStep = step;
    [1, 2, 3].forEach(n => {
      const ind = $('wizInd' + n);
      const pane = $('wizPane' + n);
      ind.classList.remove('active', 'done');
      if (n < step) ind.classList.add('done');
      else if (n === step) ind.classList.add('active');
      pane.classList.toggle('hidden', n !== step);
    });
  }

  function initWizardFromState() {
    const p = state.profile;
    $('stuNameInput').value = p.studentName || '';
    $('stuGradeSelect').value = p.grade || '九年级（初三冲刺）';

    document.querySelectorAll('#wizPane1 [data-category]').forEach(el => {
      el.classList.toggle('selected', el.dataset.category === p.enrollmentCategory);
    });
    toggleCategoryPanels();

    $('sprintSubTypeSelect').value = p.sprintSubType || 'zhongkao';
    initSprintRegionSelectors();

    $('localMaxScoreInput').value = p.localMaxScore || 680;
    $('targetCutoffScoreInput').value = p.targetCutoffScore || 618;
    $('baselineScoreInput').value = p.baselineScore || 530;

    $('artMajorMaxInput').value = p.artMajorMax || 300;
    $('artMajorScoreInput').value = p.artMajorScore || 238;
    $('artTargetCombinedInput').value = p.targetCutoffScore || 545;
    $('artCultureWeightInput').value = p.artCultureWeight || 0.5;
    $('artMajorWeightInput').value = p.artMajorWeight || 0.5;

    document.querySelectorAll('#syncConfigPanel [data-growth]').forEach(el => {
      el.classList.toggle('selected', el.dataset.growth === p.growthSubType);
    });
    $('syncSpanSelect').value = String(p.advanceSpanWeeks || 8);
    $('syncDifficultySelect').value = p.targetDifficulty || '中等';
    $('syncTargetGradeSelect').value = p.targetMasteryLevel || '良好';
    $('syncCurrentChapterInput').value = p.currentChapterNote || '';

    document.querySelectorAll('#wizPane3 [data-rhythm]').forEach(el => {
      el.classList.toggle('selected', el.dataset.rhythm === p.studyRhythm);
    });
    $('hoursPerDayInput').value = p.availableHoursPerDay || 6.5;
    $('cycleDaysSelect').value = String(p.customCycleDays || (p.studyRhythm === 'full_time' ? 1 : 7));
  }

  function toggleCategoryPanels() {
    const isSprint = state.profile.enrollmentCategory === 'graduation_sprint';
    $('sprintConfigPanel').classList.toggle('hidden', !isSprint);
    $('syncConfigPanel').classList.toggle('hidden', isSprint);
  }

  function initSprintRegionSelectors() {
    if (!bootstrap?.regions) return;
    const subType = $('sprintSubTypeSelect').value;
    state.profile.sprintSubType = subType;

    $('zkCityGroup').classList.toggle('hidden', subType !== 'zhongkao');
    $('gkTrackGroup').classList.toggle('hidden', subType !== 'gaokao_culture');
    $('artConfigBox').classList.toggle('hidden', subType !== 'gaokao_art');
    $('targetCutoffLabel').textContent = subType === 'gaokao_art'
      ? '目标院校综合分投档线（可手动改）'
      : '目标校近三年平均线（可手动改）';

    const provSelect = $('sprintProvinceSelect');
    let provinces = [];
    if (subType === 'zhongkao') {
      provinces = Object.keys(bootstrap.regions.zhongkao || {});
    } else {
      const gkProvs = Object.keys(bootstrap.regions.gaokaoProvinces || {});
      const artProvs = Object.keys(bootstrap.regions.artProvinceFormulas || {});
      provinces = Array.from(new Set([...gkProvs, ...artProvs]));
    }

    const currentProv = provinces.includes(state.profile.province) ? state.profile.province : provinces[0];
    state.profile.province = currentProv;
    provSelect.innerHTML = provinces.map(p => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join('');
    provSelect.value = currentProv;

    if (subType === 'gaokao_art') {
      const ratioSelect = $('artRatioPresetSelect');
      const presets = bootstrap.regions.artPresetRatios || {};
      ratioSelect.innerHTML = Object.entries(presets)
        .map(([k, v]) => `<option value="${escapeHtml(k)}">${escapeHtml(v.label)}</option>`).join('');
      ratioSelect.value = state.profile.artFormulaPreset || 'province_default';
      $('artCustomWeightsWrap').classList.toggle('hidden', ratioSelect.value !== 'custom');
    }

    onProvinceChanged(false);
  }

  async function onProvinceChanged(userChanged = true) {
    if (!bootstrap?.regions) return;
    const subType = $('sprintSubTypeSelect').value;
    const prov = $('sprintProvinceSelect').value;
    state.profile.province = prov;

    if (subType === 'zhongkao') {
      const citiesObj = bootstrap.regions.zhongkao[prov]?.cities || {};
      const cityNames = Object.keys(citiesObj);
      const targetCity = cityNames.includes(state.profile.city) && !userChanged ? state.profile.city : cityNames[0];
      state.profile.city = targetCity || '';
      $('sprintCitySelect').innerHTML = cityNames.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
      $('sprintCitySelect').value = state.profile.city;
    } else if (subType === 'gaokao_culture') {
      const tracks = bootstrap.regions.gaokaoProvinces[prov]?.tracks || ['物理类', '历史类'];
      const targetTrack = tracks.includes(state.profile.track) && !userChanged ? state.profile.track : tracks[0];
      state.profile.track = targetTrack;
      $('sprintTrackSelect').innerHTML = tracks.map(t => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');
      $('sprintTrackSelect').value = state.profile.track;
    }

    await fetchRegionalSchools();
  }

  async function fetchRegionalSchools() {
    const subType = $('sprintSubTypeSelect').value;
    const province = $('sprintProvinceSelect').value;
    const city = $('sprintCitySelect').value || '';
    const track = $('sprintTrackSelect').value || '物理类';

    state.profile.city = city;
    state.profile.track = track;

    try {
      const data = await apiFetch('/api/v1/regions/schools', {
        method: 'POST',
        body: JSON.stringify({ sprintSubType: subType, province, city, track })
      });

      const schoolSel = $('targetSchoolSelect');
      const schools = data.schools || [];
      schoolSel.innerHTML = schools.map((s, idx) => {
        const refScore = subType === 'gaokao_art' ? s.avgCombined : s.avg;
        return `<option value="${idx}">${escapeHtml(s.name)}（${escapeHtml(s.tier)} · 参考线 ${refScore}分）</option>`;
      }).join('');
      schoolSel.dataset.schools = JSON.stringify(schools);

      if (data.localMaxScore) {
        $('localMaxScoreInput').value = data.localMaxScore;
        state.profile.localMaxScore = Number(data.localMaxScore);
      }

      if (schools.length > 0) {
        const idx = Math.max(0, schools.findIndex(s => s.name === state.profile.targetSchoolName));
        schoolSel.value = String(idx);
        applySelectedSchool(schools[idx], data.note || data.formula?.label || '');
      } else {
        $('cutoffSourceNote').textContent = data.note || '当前地区未预置学校清单，请直接在上方检索或下方手动录入满分与录取线。';
      }

      if (subType === 'gaokao_art') {
        updateArtCalculationPreview();
      }
    } catch (err) {
      $('cutoffSourceNote').textContent = `地区参考线读取提示：${err.message}`;
    }
  }

  function applySelectedSchool(school, extraNote = '') {
    if (!school) return;
    const subType = $('sprintSubTypeSelect').value;
    state.profile.targetSchoolName = school.name;

    if (subType === 'gaokao_art') {
      const combined = Number(school.avgCombined || 540);
      $('artTargetCombinedInput').value = combined;
      $('targetCutoffScoreInput').value = combined;
      state.profile.targetCutoffScore = combined;
      $('cutoffSourceNote').innerHTML = `<strong>${escapeHtml(school.name)}</strong>（${escapeHtml(school.tier)}）：近三年综合分参照约 <strong>${combined} 分</strong>（参考纯文化最低控制约 ${school.cultureFloor || '--'} 分）。${escapeHtml(extraNote)}`;
      updateArtCalculationPreview();
    } else {
      const avg = Number(school.avg || 580);
      $('targetCutoffScoreInput').value = avg;
      state.profile.targetCutoffScore = avg;
      const threeYr = school.y1 ? `前3年：${school.y1} / ${school.y2} / ${school.y3} 分，均值 ${avg} 分` : `均值 ${avg} 分`;
      $('cutoffSourceNote').innerHTML = `<strong>${escapeHtml(school.name)}</strong>（${escapeHtml(school.tier)}）：${threeYr}。${escapeHtml(extraNote)}（如与本地当年政策有微差，直接在下方黄金校正框修改即可）`;
    }
  }

  async function lookupUnlistedSchoolCutoff() {
    const schoolName = $('customSchoolNameInput').value.trim();
    if (!schoolName) {
      $('cutoffSourceNote').textContent = '请先输入要查询的县市高中或目标院校名称。';
      return;
    }
    const btn = $('aiLookupCutoffBtn');
    btn.disabled = true;
    btn.textContent = '检索中...';
    try {
      const subType = $('sprintSubTypeSelect').value;
      const res = await apiFetch('/api/v1/ai/cutoff-lookup', {
        method: 'POST',
        body: JSON.stringify({
          examType: subType === 'zhongkao' ? 'zhongkao' : 'gaokao',
          province: $('sprintProvinceSelect').value,
          city: $('sprintCitySelect').value || '',
          track: $('sprintTrackSelect').value || '物理类',
          schoolName
        })
      });
      state.profile.targetSchoolName = res.name;
      $('localMaxScoreInput').value = res.localMaxScore;
      $('targetCutoffScoreInput').value = res.avg;
      if (subType === 'gaokao_art') $('artTargetCombinedInput').value = res.avg;

      $('cutoffSourceNote').innerHTML = `<strong>${escapeHtml(res.name)}</strong>（${res.needsReview ? '<span style="color:var(--red)">参照估算 · 需人工核对</span>' : '库内精确命中'}）：参考均值 <strong>${res.avg} 分</strong>（近3年估算 ${res.y1}/${res.y2}/${res.y3}，满分 ${res.localMaxScore}）。${escapeHtml(res.note)}`;
      if (subType === 'gaokao_art') updateArtCalculationPreview();
    } catch (err) {
      $('cutoffSourceNote').textContent = `检索失败：${err.message}`;
    } finally {
      btn.disabled = false;
      btn.textContent = 'AI 尝试检索参考线';
    }
  }

  function updateArtCalculationPreview() {
    if (!bootstrap?.regions) return;
    const province = $('sprintProvinceSelect').value;
    const preset = $('artRatioPresetSelect').value;
    $('artCustomWeightsWrap').classList.toggle('hidden', preset !== 'custom');

    const provRule = bootstrap.regions.artProvinceFormulas[province] || { cultureWeight: 0.5, majorWeight: 0.5, cultureMax: 750 };
    const cMax = Number($('localMaxScoreInput').value) || provRule.cultureMax || 750;
    const mMax = Number($('artMajorMaxInput').value) || 300;
    const mScore = Math.max(0, Math.min(mMax, Number($('artMajorScoreInput').value) || 0));
    const combinedTarget = Number($('artTargetCombinedInput').value) || Number($('targetCutoffScoreInput').value) || 540;
    $('targetCutoffScoreInput').value = combinedTarget;

    let wC = provRule.cultureWeight;
    let wM = provRule.majorWeight;
    if (preset === '50_50') { wC = 0.5; wM = 0.5; }
    else if (preset === '60_40') { wC = 0.6; wM = 0.4; }
    else if (preset === '40_60') { wC = 0.4; wM = 0.6; }
    else if (preset === 'custom') {
      const rC = Math.max(0.1, Number($('artCultureWeightInput').value) || 0.5);
      const rM = Math.max(0.1, Number($('artMajorWeightInput').value) || 0.5);
      wC = rC / (rC + rM);
      wM = rM / (rC + rM);
    }

    const majorConv = (mScore / mMax) * cMax;
    const majorContrib = majorConv * wM;
    const reqCulture = Math.max(0, Math.min(cMax, Math.ceil((combinedTarget - majorContrib) / wC)));
    const pctC = Math.round(wC * 100);
    const pctM = Math.round(wM * 100);

    $('artFormulaResultBox').innerHTML = `
      <strong>公式匹配：</strong>${escapeHtml(provRule.label || province + '艺考综合分')}<br>
      当前权重：文化 <strong>${pctC}%</strong> + 专业 <strong>${pctM}%</strong> | 专业课折算贡献：<strong>${majorContrib.toFixed(1)} 分</strong><br>
      🎯 <strong>自动倒推文化课最低目标分：${reqCulture} 分</strong>（目标综合分 ${combinedTarget} - 专业贡献 ${majorContrib.toFixed(1)}）÷ ${pctC}%
    `;
  }

  function collectProfileFromWizard() {
    const grade = $('stuGradeSelect').value;
    const isJuniorGrade = /七年级|八年级|九年级|初/.test(grade);
    const cat = state.profile.enrollmentCategory;
    const subType = $('sprintSubTypeSelect').value;

    const stage = (cat === 'graduation_sprint' && subType === 'zhongkao')
      ? 'junior'
      : ((cat === 'graduation_sprint' && subType.startsWith('gaokao')) ? 'senior' : (isJuniorGrade ? 'junior' : 'senior'));

    const p = {
      ...state.profile,
      studentName: $('stuNameInput').value.trim() || '铭师学员',
      grade,
      stage,
      sprintSubType: subType,
      province: $('sprintProvinceSelect').value || '湖北省',
      city: $('sprintCitySelect').value || '',
      track: $('sprintTrackSelect').value || '物理类',
      localMaxScore: Number($('localMaxScoreInput').value) || (stage === 'junior' ? 680 : 750),
      targetCutoffScore: Number(subType === 'gaokao_art' ? $('artTargetCombinedInput').value : $('targetCutoffScoreInput').value) || 600,
      baselineScore: Number($('baselineScoreInput').value) || 500,
      artFormulaPreset: $('artRatioPresetSelect').value || 'province_default',
      artCultureWeight: Number($('artCultureWeightInput').value) || 0.5,
      artMajorWeight: Number($('artMajorWeightInput').value) || 0.5,
      artMajorMax: Number($('artMajorMaxInput').value) || 300,
      artMajorScore: Number($('artMajorScoreInput').value) || 238,
      advanceSpanWeeks: Number($('syncSpanSelect').value) || 8,
      targetDifficulty: $('syncDifficultySelect').value || '中等',
      targetMasteryLevel: $('syncTargetGradeSelect').value || '良好',
      currentChapterNote: $('syncCurrentChapterInput').value.trim() || '同步章节跟进',
      customCycleDays: Number($('cycleDaysSelect').value) || 1,
      availableHoursPerDay: Number($('hoursPerDayInput').value) || 4
    };
    state.profile = p;
    state.manualStage = stage;
    if (bootstrap?.subjectOrder?.[stage]) {
      const validKeys = bootstrap.subjectOrder[stage].map(x => x.key);
      if (!validKeys.includes(state.manualSubject)) {
        state.manualSubject = validKeys.includes('math') ? 'math' : validKeys[0];
      }
    }
    return p;
  }

  async function calculateAndSaveWizard(finalize = false) {
    const profile = collectProfileFromWizard();
    try {
      const res = await apiFetch('/api/v1/profile/calculate', {
        method: 'POST',
        body: JSON.stringify(profile)
      });
      state.plan = res.plan;
      state.artCalculation = res.artCalculation;

      const p = state.plan;
      const previewHtml = `
        <div><strong>提分差距测算：</strong>当前起步基准 <strong>${p.baselineScore}</strong> 分 → 文化目标线 <strong>${p.effectiveTargetScore}</strong> 分（待提空间 <strong style="color:var(--red)">${p.scoreGap} 分</strong>，预计周期约 ${p.estimatedWeeksToTarget} 周）</div>
        <div style="margin-top:6px;"><strong>排期与提醒机制：</strong>${escapeHtml(p.reminderMode)}</div>
        <div style="margin-top:6px;"><strong>首发核心任务（${p.dailyTasks.length} 项）：</strong>${p.dailyTasks.map(t => escapeHtml(t.title)).join('；')}</div>
      `;
      $('wizardPlanPreviewBox').innerHTML = previewHtml;

      if (finalize) {
        state.wizardDone = true;
        state.tasks = p.dailyTasks.map(t => ({ ...t, done: false }));
        saveState(false);
        updateHeaderPill();
        $('wizardSection').classList.add('hidden');
        $('mainNavBar').classList.remove('hidden');
        switchMainView('viewStep1');
        syncToCloudNow(true);
      } else {
        saveState();
      }
    } catch (err) {
      $('wizardPlanPreviewBox').textContent = `测算失败：${err.message}`;
    }
  }

  // ==================== 导航与视图切换 ====================
  function switchMainView(viewId) {
    if (viewId === 'viewAdminConsole' && !canSwitchAdmin) {
      alert('权限不足：当前为学员/家长访问码，无法进入管理员总控台。');
      viewId = 'viewStep1';
    }
    state.activeView = viewId;
    saveState(false);

    const views = ['viewStep1', 'viewStep2', 'viewStep3', 'viewPhase2Preview', 'viewPhase3Preview', 'viewStudyNotes', 'viewAdminConsole'];
    views.forEach(id => $(id).classList.toggle('hidden', id !== viewId));

    document.querySelectorAll('.step-tab, .sub-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === viewId);
    });

    if (viewId === 'viewStep1') renderStep1Tasks();
    if (viewId === 'viewStep2') {
      renderStep2Manual();
      refreshManualNodeCounts();
      if (!kbShowcaseLoadedOnce) loadKbShowcase(false);
    }
    if (viewId === 'viewStep3') renderStep3ArchiveAndReport();
    if (viewId === 'viewPhase2Preview') initExamCenterView();
    if (viewId === 'viewPhase3Preview') initWalletView();
    if (viewId === 'viewStudyNotes') initStudyNotesView();
    if (viewId === 'viewAdminConsole') initAdminConsoleView();
  }

  // ==================== 第 1 步：今日任务 & 拍卷测漏 ====================
  function renderStep1Tasks() {
    const p = state.profile;
    const isFull = p.studyRhythm === 'full_time';
    $('rhythmModeBadge').textContent = isFull ? '全脱产 · 每日提醒' : `非脱产 · 每${p.customCycleDays || 7}天周期`;
    $('rhythmReminderBanner').innerHTML = state.plan?.reminderMode
      ? escapeHtml(state.plan.reminderMode)
      : '提示：建议每日打卡完成后前往【第 2 步：考点过关手册】查看红色红灯预警项。';

    const listEl = $('dailyTaskList');
    if (!state.tasks.length) {
      listEl.innerHTML = '<div style="color:var(--muted); font-size:13px; padding:12px 0;">暂无排期任务，可在上方向导重新生成或手动添加。</div>';
    } else {
      listEl.innerHTML = state.tasks.map((t, idx) => `
        <div class="task-item ${t.done ? 'done' : ''}">
          <label style="display:flex; gap:10px; align-items:flex-start; cursor:pointer; flex:1;">
            <input type="checkbox" data-task-idx="${idx}" ${t.done ? 'checked' : ''} style="margin-top:4px;">
            <div>
              <div style="font-weight:600; color:var(--primary);">${escapeHtml(t.title)}</div>
              <div style="font-size:12px; color:var(--muted); margin-top:2px;">预计时长：${escapeHtml(t.duration || '35 分钟')} · 优先级：${escapeHtml(t.priority || '必做')}</div>
            </div>
          </label>
          <span class="badge ${t.done ? 'badge-green' : 'badge-navy'}">${t.done ? '已完成' : '待打卡'}</span>
        </div>
      `).join('');
    }
    const doneCount = state.tasks.filter(t => t.done).length;
    $('taskProgressBadge').textContent = `${doneCount} / ${state.tasks.length}`;
  }

  function populatePaperSubjectHints() {
    if (!bootstrap?.subjectOrder) return;
    const stage = $('paperStageSelect').value || state.manualStage;
    const list = bootstrap.subjectOrder[stage] || [];
    $('paperSubjectHintSelect').innerHTML = '<option value="auto">自动识别学科</option>' +
      list.map(s => `<option value="${escapeHtml(s.key)}">${escapeHtml(s.label)}</option>`).join('');
  }

  async function compressExamImage(file) {
    const imgUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('无法解码所选图片，请更换清晰的 JPG/PNG 照片。'));
        el.src = imgUrl;
      });
      const maxEdge = 2000;
      const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);

      let dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      if (dataUrl.length > 2700000) {
        dataUrl = canvas.toDataURL('image/jpeg', 0.68);
      }
      if (dataUrl.length > 2800000) {
        throw new Error('图片压缩后仍超出 2MB 上限，请裁切单页后上传。');
      }
      return dataUrl;
    } finally {
      URL.revokeObjectURL(imgUrl);
    }
  }

  async function analyzeSelectedPaper() {
    if (!$('paperConsentCheck').checked) {
      alert('请先勾选确认已遮挡学生姓名、学校与手写隐私痕迹。');
      return;
    }
    const file = $('paperFileInput').files?.[0];
    if (!file) {
      alert('请先点击上传区选择一张试卷照片（或点击右侧示例演练按钮）。');
      return;
    }

    const btn = $('analyzePaperBtn');
    btn.disabled = true;
    btn.textContent = 'AI 识别题干结构中...';
    try {
      const dataUrl = await compressExamImage(file);
      const stage = $('paperStageSelect').value;
      const subjectHint = $('paperSubjectHintSelect').value;
      const result = await apiFetch('/api/paper/analyze', {
        method: 'POST',
        body: JSON.stringify({ image: dataUrl, consent: true, stage, subjectHint })
      });
      renderPaperReviewTable(result, stage);
    } catch (err) {
      alert(`识图未能完成：${err.message}\n提示：若当前环境未配置 Cloudflare Workers AI 额度，可先点击“载入典型摸底卷示例”验证手工标注与消灯同步链路。`);
    } finally {
      btn.disabled = false;
      btn.textContent = '识别试卷题干结构';
    }
  }

  function loadDemoPaperStructure() {
    const stage = $('paperStageSelect').value || state.manualStage;
    const isJunior = stage === 'junior';
    const demo = isJunior
      ? {
          exam: '示例试卷结构：初中数学期中阶段诊断卷（未含手写答案）',
          needsReview: true,
          reviewNotice: '当前为典型摸底卷结构示例，供本地/线下流程演练；所有题号映射与对错请以老师人工复核为准。',
          questions: [
            { no: '3', subject: 'math', scope: '一元二次方程根的判别式与韦达定理', qtype: '选择', diff: '基础', maxScore: 3, evidence: '判别式及根系关系基础辨析' },
            { no: '9', subject: 'math', scope: '反比例函数k的几何意义与面积问题', qtype: '选择', diff: '中档', maxScore: 3, evidence: '双曲线图形面积定值' },
            { no: '16', subject: 'math', scope: '二次函数与线段最值问题（将军饮马、胡不归等）', qtype: '填空', diff: '中档', maxScore: 4, evidence: '抛物线对称轴动点周长最小' },
            { no: '24', subject: 'math', scope: '二次函数与三角形存在性问题（等腰、直角等）', qtype: '综合', diff: '压轴', maxScore: 12, evidence: '动点直角三角形分类讨论' }
          ]
        }
      : {
          exam: '示例试卷结构：高二/高三数学综合测漏卷（未含手写答案）',
          needsReview: true,
          reviewNotice: '当前为典型摸底卷结构示例，供本地/线下流程演练；所有题号映射与对错请以老师人工复核为准。',
          questions: [
            { no: '4', subject: 'math', scope: '复数的几何意义与模长', qtype: '选择', diff: '基础', maxScore: 5, evidence: '复平面两点距离几何含义' },
            { no: '11', subject: 'math', scope: '函数的单调性与奇偶性综合', qtype: '选择', diff: '中档', maxScore: 6, evidence: '抽象不等式解集求解' },
            { no: '14', subject: 'math', scope: '利用导数研究函数的极值与最值', qtype: '填空', diff: '中档', maxScore: 5, evidence: '含参三次函数极值点存在条件' },
            { no: '19', subject: 'math', scope: '椭圆与直线的位置关系及弦长问题', qtype: '综合', diff: '压轴', maxScore: 17, evidence: '联立韦达定理与面积定值论证' }
          ]
        };
    renderPaperReviewTable(demo, stage);
  }

  function findBestMatchingNode(stage, subjectKey, scopeText, evidenceText = '') {
    if (!bootstrap?.catalog?.[stage]) return null;
    const subj = bootstrap.catalog[stage][subjectKey] || Object.values(bootstrap.catalog[stage])[0];
    if (!subj) return null;
    const nodes = subj.chapters.flatMap(c => c.items);
    const queryRaw = `${scopeText || ''} ${evidenceText || ''}`.trim();
    if (!queryRaw || !nodes.length) return nodes[0] || null;

    const stripMeta = s => String(s || '')
      .replace(/第\s*\d+\s*[章节讲课]|专题\s*[\d\-]+|题型(?:方法)?\s*\d+\s*[:：]?|知识\s*\d+|【[^】]*】|（共\d+小题）/g, ' ')
      .trim();
    const stopSet = new Set(['条件', '方法', '问题', '性质', '判断', '计算', '综合', '应用', '基础', '专题', '知识']);
    const qClean = queryRaw.replace(/[^\u4e00-\u9fa5A-Za-z0-9]/g, '').toLowerCase();
    const enTokens = (queryRaw.match(/[A-Za-z]{2,}/g) || []).map(w => w.toLowerCase());

    let best = null;
    let bestScore = -1;
    nodes.forEach((n, idx) => {
      let score = 0;
      const chClean = stripMeta(n.chapterTitle);
      const tClean = stripMeta(n.title);
      const targetCompact = `${chClean}${tClean}`.replace(/[^\u4e00-\u9fa5A-Za-z0-9]/g, '').toLowerCase();

      for (let i = 0; i < qClean.length - 1; i++) {
        const bg = qClean.slice(i, i + 2);
        if (stopSet.has(bg)) continue;
        if (tClean.toLowerCase().includes(bg)) score += 3;
        else if (chClean.toLowerCase().includes(bg)) score += 1.5;
      }
      for (const w of enTokens) {
        if (targetCompact.includes(w)) score += 3;
      }
      if (qClean.length >= 2 && targetCompact.includes(qClean.slice(0, 6))) score += 6;
      if (score > bestScore) {
        bestScore = score;
        best = n;
      } else if (score === bestScore && score === 0 && best === null) {
        best = nodes[idx];
      }
    });
    return best || nodes[0] || null;
  }

  function renderPaperReviewTable(result, stage) {
    paperDraft = { stage, ...result };
    $('paperResultWrap').classList.remove('hidden');
    $('paperExamTitleText').textContent = `${result.exam || '未命名试卷'} — 【需人工复核】`;

    const subjOptsCache = {};
    const getOptionsForSubj = (sKey, selectedNodeId) => {
      const k = bootstrap?.catalog?.[stage]?.[sKey] ? sKey : (Object.keys(bootstrap?.catalog?.[stage] || {})[0] || 'math');
      if (!subjOptsCache[k]) {
        const chapters = bootstrap?.catalog?.[stage]?.[k]?.chapters || [];
        subjOptsCache[k] = chapters.map(ch => ({
          title: ch.title,
          items: ch.items || []
        }));
      }
      return subjOptsCache[k].map(ch => `
        <optgroup label="${escapeHtml(ch.title)}">
          ${ch.items.map(n => `<option value="${escapeHtml(n.nodeId)}" ${n.nodeId === selectedNodeId ? 'selected' : ''}>${escapeHtml(n.title)}</option>`).join('')}
        </optgroup>
      `).join('');
    };

    $('paperQuestionsTableBody').innerHTML = (result.questions || []).map((q, idx) => {
      const subjKey = q.subject === 'physics' ? 'phys' : (bootstrap?.catalog?.[stage]?.[q.subject] ? q.subject : 'math');
      const chapters = bootstrap?.catalog?.[stage]?.[subjKey]?.chapters || [];
      const allNodes = chapters.flatMap(c => (c.items || []).map(item => ({ ...item, chapterTitle: item.chapterTitle || c.title })));
      const backendNode = q.manualNodeId ? allNodes.find(n => n.nodeId === q.manualNodeId) : null;
      const matched = backendNode || findBestMatchingNode(stage, subjKey, q.scope, q.evidence);
      q._mappedNodeId = matched?.nodeId || '';
      q._verdict = idx >= 2 ? 'wrong' : 'correct'; // 引导老师核对，用户可自由改选
      const paperHumanLabel = formatManualQuestionLabel({
        seq: q.no || (idx + 1),
        stage,
        subjectKey: subjKey,
        chapterTitle: matched?.chapterTitle || '',
        manualNodeTitle: matched?.title || '待定位细分题型'
      });

      return `
        <tr>
          <td><strong>第 ${escapeHtml(q.no)} 题</strong></td>
          <td>
            <span class="badge badge-navy">${escapeHtml(paperHumanLabel)}</span>
            <div style="font-weight:600; margin-top:4px;">${escapeHtml(q.scope || q.evidence || '待定位考点')}</div>
            <div style="font-size:11.5px; color:var(--muted);">需人工复核 · 题型：${escapeHtml(q.qtype || '综合')}</div>
          </td>
          <td>${escapeHtml(q.diff || '待确认')}<br><span style="font-size:11.5px; color:var(--muted);">${q.maxScore ? q.maxScore + '分' : '--'}</span></td>
          <td>
            <select class="select" data-paper-node="${idx}" style="font-size:12px; min-width:210px;">
              ${getOptionsForSubj(subjKey, q._mappedNodeId)}
            </select>
          </td>
          <td>
            <select class="select" data-paper-verdict="${idx}" style="font-size:12px; min-width:140px;">
              <option value="correct" ${q._verdict === 'correct' ? 'selected' : ''}>✓ 老师核对：正确</option>
              <option value="wrong" ${q._verdict === 'wrong' ? 'selected' : ''}>✕ 老师核对：不会/做错</option>
              <option value="explained">💡 错题已当面讲解</option>
              <option value="ignore">暂不计入手册</option>
            </select>
          </td>
        </tr>
      `;
    }).join('');
  }

  function syncPaperResultsToManual() {
    if (!paperDraft?.questions?.length) return;
    let updatedCount = 0;
    let wrongAdded = 0;
    let firstTargetNode = null;

    paperDraft.questions.forEach((q, idx) => {
      const nodeSel = document.querySelector(`[data-paper-node="${idx}"]`);
      const verdictSel = document.querySelector(`[data-paper-verdict="${idx}"]`);
      const nodeId = nodeSel?.value;
      const verdict = verdictSel?.value;
      if (!nodeId || verdict === 'ignore') return;

      const prev = state.progress[nodeId] || {
        planned_count: 5,
        completed_count: 0,
        wrong_count: 0,
        explained_count: 0,
        consecutive_wrong: 0
      };
      const isWrong = verdict === 'wrong' || verdict === 'explained';
      const next = {
        planned_count: Math.max(prev.planned_count || 5, (prev.completed_count || 0) + 1),
        completed_count: (prev.completed_count || 0) + 1,
        wrong_count: (prev.wrong_count || 0) + (isWrong ? 1 : 0),
        explained_count: (prev.explained_count || 0) + (verdict === 'explained' ? 1 : 0),
        consecutive_wrong: isWrong ? Math.max(2, (prev.consecutive_wrong || 0) + 1) : 0
      };
      // 说明：拍卷测漏中若某单题老师判定不会/错，单题错误率即达 100%（>=40%），自动触发红灯提示学生排查
      state.progress[nodeId] = next;
      updatedCount += 1;
      if (isWrong) wrongAdded += 1;
      if (!firstTargetNode && isWrong) firstTargetNode = nodeId;
    });

    if (firstTargetNode) {
      const m = firstTargetNode.match(/^(junior|senior)_([a-z]+)_/);
      if (m) {
        state.manualStage = m[1];
        state.manualSubject = m[2];
        const chMatch = firstTargetNode.match(/^([a-z]+_[a-z]+_c\d+)_/);
        if (chMatch) openChapterIds.add(chMatch[1]);
      }
    }

    saveState();
    alert(`已将 ${updatedCount} 道人工核对题目写入《考点过关手册》（新增错题 ${wrongAdded} 处），系统已自动点亮红黄绿灯！即将为您跳转至第 2 步查看状态灯与生成消灯包。`);
    switchMainView('viewStep2');
  }

  // ==================== 第 2 步：考点过关手册（全自动红黄绿灯 + 5项字段） ====================
  function evaluateNodeProgress(raw = {}, defaultPlanned = 5) {
    const th = state.thresholds || { redErrorRate: 0.40, yellowErrorRate: 0.15, redConsecutiveWrong: 2 };
    const planned = Math.max(1, Number(raw.planned_count ?? defaultPlanned ?? 5));
    const completed = Math.max(0, Number(raw.completed_count ?? 0));
    const wrong = Math.max(0, Math.min(completed, Number(raw.wrong_count ?? 0)));
    const explained = Math.max(0, Number(raw.explained_count ?? 0));
    const consecutiveWrong = Math.max(0, Number(raw.consecutive_wrong ?? 0));

    if (completed === 0) {
      return {
        planned_count: planned,
        completed_count: 0,
        wrong_count: 0,
        explained_count: explained,
        consecutive_wrong: 0,
        errorRatePct: 0,
        light_status: explained > 0 ? 'yellow' : 'unstarted',
        lightLabel: explained > 0 ? '🟡 黄灯 · 待复测' : '⚪ 未排查',
        is_passed: false
      };
    }

    const rate = wrong / completed;
    const errorRatePct = Math.round(rate * 100);

    if (rate >= Number(th.redErrorRate) || consecutiveWrong >= Number(th.redConsecutiveWrong)) {
      return {
        planned_count: planned,
        completed_count: completed,
        wrong_count: wrong,
        explained_count: explained,
        consecutive_wrong: consecutiveWrong,
        errorRatePct,
        light_status: 'red',
        lightLabel: `🔴 红灯 · 错${errorRatePct}%`,
        is_passed: false
      };
    }

    if (rate >= Number(th.yellowErrorRate) || completed < planned || (explained > 0 && wrong > 0 && rate >= Number(th.yellowErrorRate) * 0.6)) {
      return {
        planned_count: planned,
        completed_count: completed,
        wrong_count: wrong,
        explained_count: explained,
        consecutive_wrong: consecutiveWrong,
        errorRatePct,
        light_status: 'yellow',
        lightLabel: `🟡 黄灯 · ${errorRatePct}%`,
        is_passed: false
      };
    }

    return {
      planned_count: planned,
      completed_count: completed,
      wrong_count: wrong,
      explained_count: explained,
      consecutive_wrong: consecutiveWrong,
      errorRatePct,
      light_status: 'green',
      lightLabel: `🟢 绿灯 · 已过关`,
      is_passed: true
    };
  }

  function computeSubjectStatsLocal(stage, subjectKey) {
    const subj = bootstrap?.catalog?.[stage]?.[subjectKey];
    if (!subj) return null;

    let redCount = 0;
    let yellowCount = 0;
    let greenCount = 0;
    let unstartedCount = 0;
    const redNodes = [];
    const yellowNodes = [];
    const groupStats = {};

    subj.chapters.forEach(ch => {
      const grp = ch.group || ch.title;
      if (!groupStats[grp]) groupStats[grp] = { total: 0, passed: 0, red: 0, yellow: 0 };

      ch.items.forEach(item => {
        const ev = evaluateNodeProgress(state.progress[item.nodeId], item.defaultPlannedCount);
        groupStats[grp].total += 1;
        if (ev.light_status === 'red') {
          redCount += 1;
          groupStats[grp].red += 1;
          redNodes.push({ ...item, progress: ev });
        } else if (ev.light_status === 'yellow') {
          yellowCount += 1;
          groupStats[grp].yellow += 1;
          yellowNodes.push({ ...item, progress: ev });
        } else if (ev.light_status === 'green') {
          greenCount += 1;
          groupStats[grp].passed += 1;
        } else {
          unstartedCount += 1;
        }
      });
    });

    const startedNodes = redCount + yellowCount + greenCount;
    const passRatePct = startedNodes > 0 ? Math.round((greenCount / startedNodes) * 100) : 0;
    return {
      stage,
      subjectKey,
      subjectLabel: subj.label,
      totalNodes: subj.totalNodes,
      startedNodes,
      redCount,
      yellowCount,
      greenCount,
      unstartedCount,
      passRatePct,
      redNodes,
      yellowNodes,
      groupStats
    };
  }

  function renderStep2Manual() {
    if (!bootstrap?.catalog) return;
    const stage = state.manualStage === 'senior' ? 'senior' : 'junior';
    $('manualStageJuniorBtn').className = `btn btn-sm ${stage === 'junior' ? 'btn-primary' : 'btn-outline'}`;
    $('manualStageSeniorBtn').className = `btn btn-sm ${stage === 'senior' ? 'btn-primary' : 'btn-outline'}`;

    const order = bootstrap.subjectOrder[stage] || [];
    if (!order.some(s => s.key === state.manualSubject)) {
      state.manualSubject = order[0]?.key || 'math';
    }

    $('subjectPillsBar').innerHTML = order.map(s => {
      const st = computeSubjectStatsLocal(stage, s.key);
      const redTag = st?.redCount > 0 ? ` · 🔴${st.redCount}` : '';
      return `<button type="button" class="subj-pill ${s.key === state.manualSubject ? 'active' : ''}" data-subj="${escapeHtml(s.key)}">${escapeHtml(s.label)}${redTag}</button>`;
    }).join('');

    const subj = bootstrap.catalog[stage][state.manualSubject];
    const stats = computeSubjectStatsLocal(stage, state.manualSubject);
    if (!subj || !stats) return;

    $('kpiTotalNodes').textContent = stats.totalNodes;
    $('kpiRedCount').textContent = stats.redCount;
    $('kpiYellowCount').textContent = stats.yellowCount;
    $('kpiGreenCount').textContent = stats.greenCount;
    $('kpiPassRate').textContent = `${stats.passRatePct}%`;

    // 高考英语笔试题型与真题快筛中心，保留完整题组。
    const enHub = $('seniorEnQuickHub');
    if (enHub) {
      if (stage === 'senior' && state.manualSubject === 'en') {
        const readingTotal = getNodeQuestionStats('senior_en_reading_all').totalCount;
        const sevenTotal = getNodeQuestionStats('senior_en_c36_i5').totalCount;
        const clozeTotal = getNodeQuestionStats('senior_en_c36_i6').totalCount;
        const gfTotal = getNodeQuestionStats('senior_en_c36_i7').totalCount;
        const appliedTotal = getNodeQuestionStats('senior_en_c34_i1').totalCount;
        const contTotal = getNodeQuestionStats('senior_en_c34_i6').totalCount;
        const allEnTotal = getNodeQuestionStats('all_senior_en').totalCount;
        enHub.classList.remove('hidden');
        enHub.innerHTML = `
          <div class="en-quick-hub">
            <div class="en-quick-hub-head">
              <div>
                <strong style="font-size:14.5px; color:var(--primary);">🇬🇧 高考英语核心笔试真题实战中心</strong>
                <span class="badge badge-gold" style="margin-left:6px;">整题组对照呈现 · 严禁拆散单题</span>
              </div>
              <button type="button" class="btn btn-primary btn-sm" data-open-node-bank="all_senior_en">📚 查看全部真题题组 (${allEnTotal} 组) →</button>
            </div>
            <div class="en-quick-grid">
              <button type="button" class="en-quick-tile" data-open-node-bank="senior_en_reading_all">
                <span class="en-quick-tile-title">📖 阅读理解（A/B/C/D篇）</span>
                <span class="en-quick-tile-meta">应用文 · 记叙文 · 议论文 · 说明文（${readingTotal} 组）</span>
              </button>
              <button type="button" class="en-quick-tile" data-open-node-bank="senior_en_c36_i5">
                <span class="en-quick-tile-title">🧩 阅读理解七选五</span>
                <span class="en-quick-tile-meta">上下文衔接 · 原文备选池对照（${sevenTotal} 组）</span>
              </button>
              <button type="button" class="en-quick-tile" data-open-node-bank="senior_en_c36_i6">
                <span class="en-quick-tile-title">✍️ 完形填空</span>
                <span class="en-quick-tile-meta">15空 / 20空整篇语境对照选填（${clozeTotal} 组）</span>
              </button>
              <button type="button" class="en-quick-tile" data-open-node-bank="senior_en_c36_i7">
                <span class="en-quick-tile-title">📐 语法填空</span>
                <span class="en-quick-tile-meta">有/无提示词 10 空在线填写（${gfTotal} 组）</span>
              </button>
              <button type="button" class="en-quick-tile" data-open-node-bank="senior_en_c34_i1">
                <span class="en-quick-tile-title">✉️ 应用文写作</span>
                <span class="en-quick-tile-meta">审题破题 · 高分范文 · 亮点句型（${appliedTotal} 组）</span>
              </button>
              <button type="button" class="en-quick-tile" data-open-node-bank="senior_en_c34_i6">
                <span class="en-quick-tile-title">📝 读后续写</span>
                <span class="en-quick-tile-meta">双段首句衔接逻辑 · 情节推进（${contTotal} 组）</span>
              </button>
            </div>
          </div>
        `;
      } else {
        enHub.classList.add('hidden');
        enHub.innerHTML = '';
      }
    }

    // 高考政治专属：统编版七册新教材与真题样板快筛中心
    const polHub = $('seniorPoliticsQuickHub');
    if (polHub) {
      if (stage === 'senior' && state.manualSubject === 'politics') {
        const allPolTotal = getNodeQuestionStats('all_senior_politics').totalCount;
        const polBooks = [
          { nodeId: 'senior_politics_book_1', title: '必修1《中国特色社会主义》', desc: '社会形态演进 · 习近平新时代中国特色社会主义思想' },
          { nodeId: 'senior_politics_book_2', title: '必修2《经济与社会》', desc: '市场配置 · 政府调控 · 新发展理念 · 社会保障' },
          { nodeId: 'senior_politics_book_3', title: '必修3《政治与法治》', desc: '党的领导 · 人民当家作主 · 全面依法治国' },
          { nodeId: 'senior_politics_book_4', title: '必修4《哲学与文化》', desc: '唯物论辩证法 · 历史观价值观 · 文化传承创新' },
          { nodeId: 'senior_politics_book_5', title: '选必1《当代国际政治与经济》', desc: '国家结构 · 世界多极化 · 经济全球化 · 全球治理' },
          { nodeId: 'senior_politics_book_6', title: '选必2《法律与生活》', desc: '民事权利 · 侵权责任 · 婚姻继承 · 劳动与诉讼' },
          { nodeId: 'senior_politics_book_7', title: '选必3《逻辑与思维》', desc: '形式逻辑推理 · 辩证思维 · 创新逆向思维' }
        ];
        polHub.classList.remove('hidden');
        polHub.innerHTML = `
          <div class="en-quick-hub">
            <div class="en-quick-hub-head">
              <div>
                <strong style="font-size:14.5px; color:var(--primary);">⚖️ 高中政治 · 统编版七册新教材真题实战中心</strong>
                <span class="badge badge-gold" style="margin-left:6px;">五维旗舰精解 · 教材页码溯源 · 必背知识总结</span>
              </div>
              <button type="button" class="btn btn-primary btn-sm" data-open-node-bank="all_senior_politics">📚 查看全部高考政治真题 (${allPolTotal} 题) →</button>
            </div>
            <div class="pol-book-pill-row">
              ${polBooks.map(bk => {
                const cnt = getNodeQuestionStats(bk.nodeId).totalCount;
                return `
                  <button type="button" class="en-quick-tile" data-open-node-bank="${escapeHtml(bk.nodeId)}">
                    <span class="en-quick-tile-title">📘 ${escapeHtml(bk.title)}</span>
                    <span class="en-quick-tile-meta">${escapeHtml(bk.desc)}（${cnt} 题）</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        `;
      } else {
        polHub.classList.add('hidden');
        polHub.innerHTML = '';
      }
    }

    const keyword = ($('manualSearchInput').value || '').trim().toLowerCase();
    const filterLight = $('manualLightFilter').value || 'all';

    // 默认展开前 1 个章或含筛选结果的章
    if (openChapterIds.size === 0 && subj.chapters[0]) {
      openChapterIds.add(subj.chapters[0].chapterId);
    }

    const isSharedSkillEnChapter = chId => (
      stage === 'senior' && state.manualSubject === 'en' &&
      ['senior_en_c27', 'senior_en_c28', 'senior_en_c29', 'senior_en_c30'].includes(chId)
    );
    const unitNoun = (stage === 'senior' && state.manualSubject === 'en') ? '组' : '题';

    const html = subj.chapters.map(ch => {
      const filteredItems = ch.items.filter(item => {
        const ev = evaluateNodeProgress(state.progress[item.nodeId], item.defaultPlannedCount);
        const matchLight = filterLight === 'all' || ev.light_status === filterLight;
        const matchText = !keyword || item.title.toLowerCase().includes(keyword) || ch.title.toLowerCase().includes(keyword);
        return matchLight && matchText;
      });
      if (!filteredItems.length) return '';

      let chRed = 0;
      let chYellow = 0;
      let chGreen = 0;
      let chQTotal = 0;
      filteredItems.forEach(it => {
        const ev = evaluateNodeProgress(state.progress[it.nodeId], it.defaultPlannedCount);
        if (ev.light_status === 'red') chRed += 1;
        else if (ev.light_status === 'yellow') chYellow += 1;
        else if (ev.light_status === 'green') chGreen += 1;
        const itemQCount = getNodeQuestionStats(it.nodeId).totalCount;
        if (isSharedSkillEnChapter(ch.chapterId)) chQTotal = Math.max(chQTotal, itemQCount);
        else chQTotal += itemQCount;
      });

      const isOpen = openChapterIds.has(ch.chapterId) || Boolean(keyword) || filterLight !== 'all';

      const rowsHtml = filteredItems.map(item => {
        const ev = evaluateNodeProgress(state.progress[item.nodeId], item.defaultPlannedCount);
        const qStat = getNodeQuestionStats(item.nodeId);
        const qCountBadge = qStat.totalCount > 0
          ? `<button type="button" class="node-qcount-badge has-items" data-open-node-bank="${escapeHtml(item.nodeId)}" title="可用 ${qStat.totalCount} ${unitNoun}（已审核 ${qStat.approvedCount} · 待复核 ${qStat.unreviewedCount}），点击展开右侧题库抽屉">共 ${qStat.totalCount} ${unitNoun} ▸</button>`
          : `<span class="node-qcount-badge is-empty" title="该题型暂无入库题目">暂无题目</span>`;
        const packBtnClass = ev.light_status === 'red' ? 'btn btn-sm btn-primary' : 'btn btn-sm btn-outline';
        const packBtnLabel = ev.light_status === 'red' ? '⚡ 一键消灯任务包' : '复习巩固包';
        return `
          <tr>
            <td>
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <span style="font-weight:600; color:var(--primary); cursor:pointer; text-decoration:underline; text-underline-offset:3px;" data-open-node-bank="${escapeHtml(item.nodeId)}" title="点击滑出右侧题库抽屉，查看题目与答案并勾选组卷">${escapeHtml(item.title)}</span>
                ${qCountBadge}
              </div>
              <div style="font-size:11.5px; color:var(--muted); margin-top:3px;">难度档：${escapeHtml(item.difficultyTag)}${qStat.totalCount > 0 ? ` · 点击题型或徽章查题并组卷（已审 ${qStat.approvedCount} / 待复核 ${qStat.unreviewedCount}）` : ''}</div>
            </td>
            <td><input type="number" class="stat-num-input" min="1" max="99" value="${ev.planned_count}" data-node="${escapeHtml(item.nodeId)}" data-field="planned_count"></td>
            <td><input type="number" class="stat-num-input" min="0" max="99" value="${ev.completed_count}" data-node="${escapeHtml(item.nodeId)}" data-field="completed_count"></td>
            <td><input type="number" class="stat-num-input" min="0" max="99" value="${ev.wrong_count}" data-node="${escapeHtml(item.nodeId)}" data-field="wrong_count"></td>
            <td><input type="number" class="stat-num-input" min="0" max="99" value="${ev.explained_count}" data-node="${escapeHtml(item.nodeId)}" data-field="explained_count"></td>
            <td>
              <span class="light-dot ${ev.light_status}">${escapeHtml(ev.lightLabel)}</span>
              <div style="font-size:11px; color:var(--muted); margin-top:2px;">${ev.is_passed ? '已过关 ✓' : '未过关'}</div>
            </td>
            <td>
              <div style="display:flex; flex-direction:column; gap:4px; align-items:flex-start;">
                <button type="button" class="${packBtnClass}" data-open-pack="${escapeHtml(item.nodeId)}">${packBtnLabel}</button>
                <button type="button" class="btn btn-sm btn-outline" data-open-node-bank="${escapeHtml(item.nodeId)}">📚 打开题库抽屉${qStat.totalCount > 0 ? ` (${qStat.totalCount})` : ''}</button>
              </div>
            </td>
          </tr>
        `;
      }).join('');

      return `
        <div class="chapter-accordion">
          <div class="chapter-header" data-toggle-ch="${escapeHtml(ch.chapterId)}">
            <span>${ch.group ? `<span class="badge badge-navy" style="margin-right:6px;">${escapeHtml(ch.group)}</span>` : ''}${escapeHtml(ch.title)}</span>
            <span style="font-size:12px; color:var(--muted);">
              ${chRed ? `🔴${chRed} ` : ''}${chYellow ? `🟡${chYellow} ` : ''}${chGreen ? `🟢${chGreen} ` : ''}
              题库 <strong>${chQTotal}</strong> ${unitNoun} · 共 ${filteredItems.length} 个节点 · 已过关 ${chGreen}/${filteredItems.length} ${isOpen ? '▾' : '▸'}
            </span>
          </div>
          <div class="chapter-body ${isOpen ? '' : 'hidden'}">
            <table class="data-table">
              <thead>
                <tr>
                  <th>知识点 / 题型（来自原版目录）</th>
                  <th>计划做题数</th>
                  <th>已完成题数</th>
                  <th>不会/错误数</th>
                  <th>讲解数</th>
                  <th>是否过关</th>
                  <th>DeepTutor 消灯</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>
        </div>
      `;
    }).join('');

    $('manualChaptersContainer').innerHTML = html || '<div class="notice-box">当前筛选条件下暂无匹配考点，可切换状态灯筛选条件查看全部目录。</div>';
  }

  // ==================== DeepTutor 消灯任务包抽屉闭环 ====================
  async function openLightClearPackModal(nodeId) {
    const raw = state.progress[nodeId] || {};
    try {
      const { pack } = await apiFetch('/api/v1/packs/generate', {
        method: 'POST',
        body: JSON.stringify({
          nodeId,
          progress: raw,
          thresholds: state.thresholds
        })
      });
      currentPack = pack;
      $('packModalTitle').textContent = `专属消灯任务包 · ${pack.topicTitle}`;
      $('packLightBadge').textContent = pack.beforeLightLabel || '待消灯';
      $('packLightBadge').className = `badge ${pack.beforeLight === 'red' ? 'badge-red' : (pack.beforeLight === 'yellow' ? 'badge-yellow' : 'badge-navy')}`;
      $('packSubMeta').textContent = `${pack.subjectLabel} · ${pack.chapterTitle} · 触发依据：${pack.triggerReason}`;
      $('packDiagnosisText').textContent = pack.diagnosisReason;
      $('packAdviceText').textContent = pack.adviceText;

      $('packKbList').innerHTML = (pack.knowledgeDocs || []).map(doc => `
        <div class="kb-card">
          <div style="display:flex; justify-content:space-between; gap:8px; margin-bottom:4px;">
            <strong>${escapeHtml(doc.title)}</strong>
            <span class="badge badge-navy">${escapeHtml(doc.kbCategory)}</span>
          </div>
          <div style="font-size:12.5px; color:var(--muted); margin-bottom:6px;">${escapeHtml(doc.summary)}</div>
          <ul style="margin:0; padding-left:18px; font-size:12.5px;">
            ${(doc.checklist || []).map(li => `<li>${escapeHtml(li)}</li>`).join('')}
          </ul>
        </div>
      `).join('');

      $('packQuestionsList').innerHTML = (pack.practiceQuestions || []).map((q, idx) => {
        const safeSvg = sanitizeSafeSvg(q.diagramSvg);
        const imgHtml = renderQuestionImageHtml(q.imageUrl || q.image_url || q.diagramUrl);
        const optsHtml = Array.isArray(q.options) && q.options.length
          ? `<div style="font-size:12.5px; color:var(--text); margin:4px 0 6px; padding-left:8px; display:grid; grid-template-columns:repeat(auto-fit,minmax(160px,1fr)); gap:4px 12px;">${q.options.map(o => `<div>${escapeHtml(o)}</div>`).join('')}</div>`
          : '';
        const packLabel = formatManualQuestionLabel({
          seq: idx + 1,
          stage: q.stage || pack.stage || state.manualStage,
          subjectKey: q.subjectKey || pack.subjectKey || state.manualSubject,
          subjectLabel: q.subjectLabel || pack.subjectLabel || '',
          chapterTitle: q.chapterTitle || pack.chapterTitle || '',
          manualNodeTitle: q.manualNodeTitle || pack.topicTitle || ''
        });
        return `
        <div class="practice-row">
          <div style="display:flex; justify-content:space-between; margin-bottom:4px; gap:6px; flex-wrap:wrap;">
            <strong>${escapeHtml(packLabel)}</strong>
            ${wrongQuestionButton(q, pack)}
            <div style="display:flex; gap:6px; align-items:center;">
              <span class="badge badge-navy">${escapeHtml(q.type)}</span>
              ${q.reviewStatus === 'unreviewed' ? '<span class="badge badge-gold">待老师复核</span>' : ''}
              <span class="badge badge-gold">难度：${escapeHtml(q.difficulty)}</span>
            </div>
          </div>
          <div style="font-size:13.5px; margin-bottom:4px;">${escapeHtml(q.prompt)}</div>
          ${safeSvg ? `<div class="exam-q-svg">${safeSvg}</div>` : ''}
          ${imgHtml}
          ${optsHtml}
          <div style="font-size:12px; color:var(--accent);">破题提示：${escapeHtml(q.keyHint)}</div>
        </div>
      `;
      }).join('');

      renderMathInContainer($('packKbList'));
      renderMathInContainer($('packQuestionsList'));
      $('packRetestCompletedInput').value = 3;
      $('packRetestWrongInput').value = 0;
      $('packDrawerBackdrop').classList.remove('hidden');
      silentSelfStudyTrack('light_pack');
    } catch (err) {
      alert(`生成消灯包失败：${err.message}`);
    }
  }

  function getNodeQuestionStats(nodeId) {
    const raw = bootstrap?.nodeQuestionCounts?.[nodeId];
    return {
      totalCount: Number(raw?.totalCount || 0),
      approvedCount: Number(raw?.approvedCount || 0),
      unreviewedCount: Number(raw?.unreviewedCount || 0)
    };
  }

  async function refreshManualNodeCounts() {
    if (!accessCode || !bootstrap?.d1Enabled) return;
    try {
      const data = await apiFetch('/api/v1/manual/node-counts');
      if (data?.nodeQuestionCounts && bootstrap) {
        bootstrap.nodeQuestionCounts = data.nodeQuestionCounts;
        if (state.activeView === 'viewStep2') renderStep2Manual();
      }
    } catch (_) { /* keep existing counts if transient error */ }
  }

  let currentNodeBankState = {
    nodeId: '',
    node: null,
    items: [],
    kbDocs: [],
    selectedIds: new Set(),
    page: 1,
    pageSize: 20,
    total: 0,
    totalPages: 1,
    overallTotal: 0,
    approvedCount: 0,
    unreviewedCount: 0,
    countsByDiff: {},
    countsByType: {},
    isSeniorEn: false,
    isSeniorPolitics: false,
    availableYears: [],
    availablePaperTypes: [],
    availableBooks: [],
    difficulty: 'all',
    qtype: 'all',
    year: 'all',
    paperType: 'all',
    enCategory: 'all',
    bookFilter: 'all',
    expandAllAnswers: false
  };

  function inferSubjectAndStageFromNodeId(nodeId = '') {
    const id = String(nodeId || '');
    const m = id.match(/^(?:all_)?(senior|junior)_(cn|math|en|politics|hist|geo|phys|chem|bio)(?:_|$)/i);
    if (m) return { stage: m[1].toLowerCase(), subjectKey: m[2].toLowerCase() };
    return { stage: 'senior', subjectKey: 'math' };
  }

  function getNodeBankTypeOptions(subjectKey = 'math', stage = 'senior') {
    const sk = String(subjectKey || 'math').toLowerCase();
    const st = String(stage || 'senior').toLowerCase();
    if (sk === 'en' && st === 'senior') {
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

  function renderNodeBankTypeOptions(subjectKey = 'math', stage = 'senior') {
    const sel = $('nodeBankTypeFilter');
    if (!sel) return;
    const opts = getNodeBankTypeOptions(subjectKey, stage);
    sel.innerHTML = opts.map(o => `<option value="${escapeHtml(o.value)}">${escapeHtml(o.label)}</option>`).join('');
    const cur = currentNodeBankState.qtype || 'all';
    const valid = opts.some(o => o.value === cur) ? cur : 'all';
    currentNodeBankState.qtype = valid;
    sel.value = valid;
  }

  function updateNodeBankSelectedCounter() {
    const cnt = currentNodeBankState.selectedIds.size;
    if ($('nodeBankSelectedCountChip')) {
      $('nodeBankSelectedCountChip').textContent = `已勾选 ${cnt} 题`;
    }
    if ($('nodeBankAssembleExamBtn')) {
      $('nodeBankAssembleExamBtn').disabled = cnt === 0;
      $('nodeBankAssembleExamBtn').textContent = cnt > 0
        ? `📝 将已选 ${cnt} 题加入试卷 →`
        : '📝 请先勾选要组卷的题目';
    }
  }

  function renderNodeBankModal() {
    const {
      node, items, kbDocs, selectedIds,
      page, totalPages, total, overallTotal, approvedCount, unreviewedCount,
      countsByDiff, countsByType, expandAllAnswers, isSeniorEn, isSeniorPolitics,
      availableYears, availablePaperTypes, availableBooks
    } = currentNodeBankState;
    if (!node) return;
    const unitNoun = isSeniorEn ? '组' : '题';
    $('nodeBankModalTitle').textContent = `${node.title} · ${isSeniorEn ? '整题组真题库' : (isSeniorPolitics ? '高考政治旗舰真题库' : '题型题库')}`;
    $('nodeBankMetaBadge').textContent = `${node.subjectLabel || ''} · 共 ${overallTotal} ${unitNoun}（当前筛选 ${total} ${unitNoun}）`;
    $('nodeBankSubMeta').textContent = `${node.stage === 'junior' ? '初中' : '高中'} · ${node.chapterTitle} · 难度档：${node.difficultyTag || '标准'}`;

    const enFilterWrap = $('nodeBankEnFiltersWrap');
    renderNodeBankTypeOptions(node.subjectKey, node.stage);
    if (enFilterWrap) {
      const showMultiFilters = isSeniorEn || isSeniorPolitics;
      enFilterWrap.classList.toggle('hidden', !showMultiFilters);
      if (showMultiFilters) {
        if ($('nodeBankEnCatFilter')) {
          $('nodeBankEnCatFilter').classList.toggle('hidden', !isSeniorEn);
          $('nodeBankEnCatFilter').value = currentNodeBankState.enCategory || 'all';
        }
        if ($('nodeBankBookFilter')) {
          $('nodeBankBookFilter').classList.toggle('hidden', !isSeniorPolitics);
          if (isSeniorPolitics) {
            const curBk = currentNodeBankState.bookFilter || 'all';
            const bkOpts = (availableBooks && availableBooks.length)
              ? availableBooks
              : [
                  { key: 'book1', label: '必修1《中国特色社会主义》' },
                  { key: 'book2', label: '必修2《经济与社会》' },
                  { key: 'book3', label: '必修3《政治与法治》' },
                  { key: 'book4', label: '必修4《哲学与文化》' },
                  { key: 'book5', label: '选必1《当代国际政治与经济》' },
                  { key: 'book6', label: '选必2《法律与生活》' },
                  { key: 'book7', label: '选必3《逻辑与思维》' }
                ];
            $('nodeBankBookFilter').innerHTML = `<option value="all">全部统编七册教材</option>` +
              bkOpts.map(b => `<option value="${escapeHtml(b.key)}">${escapeHtml(b.label)}</option>`).join('');
            $('nodeBankBookFilter').value = bkOpts.some(b => b.key === curBk) ? curBk : 'all';
          }
        }
        if ($('nodeBankYearFilter')) {
          const curYear = currentNodeBankState.year || 'all';
          $('nodeBankYearFilter').innerHTML = `<option value="all">全部年份</option>` +
            (availableYears || []).map(y => `<option value="${escapeHtml(y)}">${escapeHtml(y)}年真题</option>`).join('');
          $('nodeBankYearFilter').value = (availableYears || []).includes(curYear) ? curYear : 'all';
        }
        if ($('nodeBankPaperFilter')) {
          const curPaper = currentNodeBankState.paperType || 'all';
          $('nodeBankPaperFilter').innerHTML = `<option value="all">全部试卷/地区</option>` +
            (availablePaperTypes || []).map(p => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join('');
          $('nodeBankPaperFilter').value = (availablePaperTypes || []).includes(curPaper) ? curPaper : 'all';
        }
      }
    }

    if ($('nodeBankStatusSummary')) {
      $('nodeBankStatusSummary').textContent =
        `已审核 ${approvedCount} / 待复核 ${unreviewedCount} · 选${countsByType?.['选择'] || 0} 填${countsByType?.['填空'] || 0} 大${countsByType?.['大题'] || 0}（基${countsByDiff?.['基础'] || 0}/中${countsByDiff?.['中等'] || 0}/压${countsByDiff?.['压轴'] || 0}）`;
    }
    if ($('nodeBankToggleAllAnswersBtn')) {
      $('nodeBankToggleAllAnswersBtn').textContent = expandAllAnswers ? '🔼 收起全部答案与解析' : '📖 展开全部答案与解析';
    }

    const kbBox = $('nodeBankKbBox');
    if (kbDocs && kbDocs.length > 0) {
      kbBox.classList.remove('hidden');
      kbBox.innerHTML = `<div class="notice-box" style="margin:0;">
        <strong>📖 本节点配套讲义（${kbDocs.length} 篇）：</strong>
        ${kbDocs.map(d => `<div style="margin-top:4px; font-size:12.5px;">· [${escapeHtml(d.kbCategory)}] <strong>${escapeHtml(d.title)}</strong>：${escapeHtml(String(d.contentMarkdown || '').slice(0, 110))}...</div>`).join('')}
      </div>`;
    } else {
      kbBox.classList.add('hidden');
      kbBox.innerHTML = '';
    }

    const body = $('nodeBankQuestionsBody');
    if (!items.length) {
      body.innerHTML = overallTotal > 0
        ? '<div class="notice-box">当前难度/年份/题型筛选条件下暂无匹配题目，请切换筛选条件为“全部”。</div>'
        : '<div class="notice-box warn">该《过关手册》细分题型节点暂未关联入库真题，您可点击上方【⚡ 一键按此题型智能组卷】自动生成靶向过关练，或在管理员总控台补充入库真题。</div>';
      if ($('nodeBankPaginationBar')) $('nodeBankPaginationBar').innerHTML = '';
      updateNodeBankSelectedCounter();
      return;
    }

    const baseSeq = (page - 1) * currentNodeBankState.pageSize;
    body.innerHTML = items.map((q, idx) => {
      const checked = selectedIds.has(q.qId);
      const safeSvg = sanitizeSafeSvg(q.diagramSvg);
      const imgHtml = renderQuestionImageHtml(q.imageUrl);
      const optsHtml = Array.isArray(q.options) && q.options.length
        ? `<div style="font-size:12.5px; color:var(--text); margin:6px 0; padding-left:6px; display:grid; grid-template-columns:repeat(auto-fit,minmax(160px,1fr)); gap:4px 12px;">${q.options.map(o => `<div>${escapeHtml(o)}</div>`).join('')}</div>`
        : '';
      const qLabel = formatManualQuestionLabel({
        seq: baseSeq + idx + 1,
        stage: q.stage,
        subjectKey: q.subjectKey,
        subjectLabel: q.subjectLabel,
        chapterTitle: q.chapterTitle,
        manualNodeTitle: q.manualNodeTitle
      });
      const reviewTag = q.reviewStatus === 'approved'
        ? '<span class="badge badge-green">✓ 已审核真题</span>'
        : '<span class="badge badge-gold">⏳ 待复核真题</span>';
      const enMetaBadges = isEnglishQuestion(q) && q.meta
        ? `${q.meta.year ? `<span class="badge badge-navy">${escapeHtml(q.meta.year)}年</span>` : ''}${q.meta.paperType ? `<span class="badge badge-gold">${escapeHtml(q.meta.paperType)}</span>` : ''}${q.meta.enCategory ? `<span class="badge badge-navy">${escapeHtml(q.meta.enCategory)}</span>` : ''}`
        : (isPoliticsQuestion(q) && q.meta
          ? `${q.meta.year ? `<span class="badge badge-navy">${escapeHtml(q.meta.year)}年</span>` : ''}${q.meta.paperType ? `<span class="badge badge-gold">${escapeHtml(q.meta.paperType)}</span>` : ''}${q.meta.bookTitle ? `<span class="badge badge-navy">${escapeHtml(q.meta.bookTitle)}</span>` : ''}`
          : '');
      return `
        <div class="practice-row" style="border-left:4px solid ${checked ? 'var(--primary)' : '#d9e2ec'}; background:${checked ? '#f4f8ff' : '#fff'};">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:6px;">
            <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-weight:600; color:var(--primary);">
              <input type="checkbox" data-node-bank-qid="${escapeHtml(q.qId)}" ${checked ? 'checked' : ''} style="width:16px; height:16px; cursor:pointer;">
              <span>${escapeHtml(qLabel)}</span>
            </label>
            <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
              ${enMetaBadges}
              <span class="badge badge-navy">${escapeHtml(q.questionType)}</span>
              <span class="badge badge-gold">${escapeHtml(q.difficulty)}</span>
              ${reviewTag}
              ${wrongQuestionButton(q)}
            </div>
          </div>
          ${isEnglishQuestion(q)
            ? renderEnglishStemHtml(q, `nb_${baseSeq + idx}`, { safeSvg, imgHtml, fallbackOptsHtml: optsHtml })
            : `
              <div style="font-size:13.5px; line-height:1.65; white-space:pre-wrap;">${escapeHtml(q.stem)}</div>
              ${safeSvg ? `<div class="exam-q-svg">${safeSvg}</div>` : ''}
              ${imgHtml}
              ${optsHtml}
            `}
          ${q.sourceFileName ? `<div style="font-size:11.5px; color:var(--muted); margin-top:4px;">来源：${escapeHtml(q.sourceFileName)}</div>` : ''}
          <details class="node-bank-ans-details" style="margin-top:6px; font-size:12.5px; color:var(--accent);" ${expandAllAnswers ? 'open' : ''}>
            <summary style="cursor:pointer; font-weight:600;">${isEnglishQuestion(q) ? '查看五维深度解析（逐题精析 · 双模式译文 · 长难句 · 6维词汇 · 写作/笔记）' : (isHistoryQuestion(q) ? '查看《六维一体深度解析》· 统编教材溯源与笔记' : (isPoliticsQuestion(q) ? '查看《高中政治五维旗舰解析》· 统编七册教材页码溯源 · 必背知识总结' : (hasMathStudy(q) ? '查看《高中数学九维阶梯式深度学习解析》· 前置基石 · 精准SVG · 名师微笔记收藏' : '查看标准答案与解析')))}</summary>
            ${isEnglishQuestion(q)
              ? renderEnglishStudyPanelHtml(q, `nb_${baseSeq + idx}`)
              : (isHistoryQuestion(q)
                ? renderHistoryStudyPanelHtml(q, `nb_${baseSeq + idx}`)
                : (isPoliticsQuestion(q)
                  ? renderPoliticsStudyPanelHtml(q, `nb_${baseSeq + idx}`)
                  : (hasMathStudy(q)
                    ? renderMathStudyPanelHtml(q, `nb_${baseSeq + idx}`)
                    : `
                      <div style="margin-top:6px; padding:8px; background:#f8fafc; border-radius:6px; color:var(--text); line-height:1.65;">
                        <div style="white-space:pre-wrap;"><strong>标准答案：</strong>${renderQuestionAnswer(q.answer)}</div>
                        ${geographyNoteButton(q)}
                        <div style="margin-top:4px;"><strong>引导解析：</strong>${renderQuestionExplanation(q.analysis || q.explanation)}</div>
                      </div>
                    `)))}
          </details>
        </div>
      `;
    }).join('');

    const pagBar = $('nodeBankPaginationBar');
    if (pagBar) {
      pagBar.innerHTML = `
        <span style="font-size:12px; color:var(--muted);">第 ${page} / ${totalPages} 页 · 本筛选共 ${total} ${unitNoun}（每页 ${currentNodeBankState.pageSize} ${unitNoun}）</span>
        <div style="display:flex; gap:6px;">
          <button type="button" class="btn btn-outline btn-sm" data-node-bank-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>← 上一页</button>
          <button type="button" class="btn btn-outline btn-sm" data-node-bank-page="${page + 1}" ${page >= totalPages ? 'disabled' : ''}>下一页 →</button>
        </div>
      `;
    }

    updateNodeBankSelectedCounter();
    renderMathInContainer(kbBox);
    renderMathInContainer(body);
  }

  async function fetchNodeBankPage(page = 1, { autoSelectInitial = false } = {}) {
    const nodeId = currentNodeBankState.nodeId;
    if (!nodeId) return;
    $('nodeBankQuestionsBody').innerHTML = '<div class="notice-box">正在按条件读取该《过关手册》节点下的有效真题...</div>';
    try {
      const qs = new URLSearchParams({
        nodeId,
        difficulty: currentNodeBankState.difficulty || 'all',
        qtype: currentNodeBankState.qtype || 'all',
        year: currentNodeBankState.year || 'all',
        paperType: currentNodeBankState.paperType || 'all',
        enCategory: currentNodeBankState.enCategory || 'all',
        bookFilter: currentNodeBankState.bookFilter || 'all',
        page: String(page),
        pageSize: String(currentNodeBankState.pageSize || 20)
      });
      const isSeniorEnNode = nodeId.startsWith('senior_en_') || nodeId === 'all_senior_en';
      const [data] = await Promise.all([
        apiFetch(`/api/v1/manual/node-questions?${qs.toString()}`),
        isSeniorEnNode ? syncEnglishSavedNotesIndex() : Promise.resolve()
      ]);
      const items = Array.isArray(data.items) ? data.items : [];
      currentNodeBankState.node = data.node;
      currentNodeBankState.items = items;
      currentNodeBankState.kbDocs = Array.isArray(data.kbDocs) ? data.kbDocs : [];
      currentNodeBankState.page = Number(data.page || 1);
      currentNodeBankState.totalPages = Number(data.totalPages || 1);
      currentNodeBankState.total = Number(data.total || 0);
      currentNodeBankState.overallTotal = Number(data.overallTotal ?? data.total ?? 0);
      currentNodeBankState.approvedCount = Number(data.approvedCount || 0);
      currentNodeBankState.unreviewedCount = Number(data.unreviewedCount || 0);
      currentNodeBankState.countsByDiff = data.countsByDiff || {};
      currentNodeBankState.countsByType = data.countsByType || {};
      currentNodeBankState.isSeniorEn = Boolean(data.isSeniorEn || (data.node?.stage === 'senior' && data.node?.subjectKey === 'en'));
      currentNodeBankState.isSeniorPolitics = Boolean(data.isSeniorPolitics || (data.node?.stage === 'senior' && data.node?.subjectKey === 'politics'));
      currentNodeBankState.availableYears = Array.isArray(data.availableYears) ? data.availableYears : [];
      currentNodeBankState.availablePaperTypes = Array.isArray(data.availablePaperTypes) ? data.availablePaperTypes : [];
      currentNodeBankState.availableBooks = Array.isArray(data.availableBooks) ? data.availableBooks : [];
      if (autoSelectInitial && currentNodeBankState.selectedIds.size === 0 && items.length > 0) {
        items.slice(0, Math.min(8, items.length)).forEach(it => currentNodeBankState.selectedIds.add(it.qId));
      }
      renderNodeBankModal();
    } catch (err) {
      $('nodeBankQuestionsBody').innerHTML = `<div class="notice-box warn">读取节点题库失败：${escapeHtml(err.message)}</div>`;
    }
  }

  async function openNodeBankModal(nodeId, presetFilters = {}) {
    if (!nodeId) return;
    currentNodeBankState = {
      ...currentNodeBankState,
      nodeId,
      node: null,
      items: [],
      kbDocs: [],
      selectedIds: new Set(),
      page: 1,
      difficulty: presetFilters.difficulty || 'all',
      qtype: presetFilters.qtype || 'all',
      year: presetFilters.year || 'all',
      paperType: presetFilters.paperType || 'all',
      enCategory: presetFilters.enCategory || 'all',
      bookFilter: presetFilters.bookFilter || 'all',
      isSeniorEn: nodeId.startsWith('senior_en_') || nodeId === 'all_senior_en',
      isSeniorPolitics: nodeId.startsWith('senior_politics_') || nodeId === 'all_senior_politics',
      availableYears: [],
      availablePaperTypes: [],
      availableBooks: [],
      expandAllAnswers: false
    };
    const inferredMeta = inferSubjectAndStageFromNodeId(nodeId);
    renderNodeBankTypeOptions(inferredMeta.subjectKey, inferredMeta.stage);
    if ($('nodeBankDiffFilter')) $('nodeBankDiffFilter').value = currentNodeBankState.difficulty;
    if ($('nodeBankTypeFilter')) $('nodeBankTypeFilter').value = currentNodeBankState.qtype;
    if ($('nodeBankEnCatFilter')) $('nodeBankEnCatFilter').value = currentNodeBankState.enCategory;
    if ($('nodeBankBookFilter')) $('nodeBankBookFilter').value = currentNodeBankState.bookFilter;
    $('nodeBankModalTitle').textContent = '正在加载节点真题库...';
    $('nodeBankDrawerBackdrop').classList.remove('hidden');
    await fetchNodeBankPage(1, { autoSelectInitial: true });
  }

  async function smartAssembleFromNodeBank() {
    const node = currentNodeBankState.node;
    if (!node) return;
    const btn = $('nodeBankSmartAssembleBtn');
    if (btn) {
      btn.disabled = true;
      btn.textContent = '⚡ 正在智能抽取该题型试卷...';
    }
    try {
      const res = await apiFetch('/api/v1/exams/assemble-manual', {
        method: 'POST',
        body: JSON.stringify({
          studentId: state.studentId || '',
          stage: node.stage,
          gradeLabel: state.profile.gradeLabel || (node.stage === 'junior' ? '初中' : '高中'),
          subjectKey: node.subjectKey,
          selectedNodeIds: [node.nodeId],
          counts: { basic: 3, medium: 4, hard: 1 },
          examTitle: `考点消灯 · 【${node.title.slice(0, 22)}】专项过关智能卷`,
          durationMinutes: 60
        })
      });
      $('nodeBankDrawerBackdrop').classList.add('hidden');
      currentExam = res.exam;
      currentExamWarnings = res.insufficientWarnings || [];
      switchMainView('viewPhase2Preview');
      renderAssembledExam();
      loadSavedExamsDropdown();
      silentSelfStudyTrack('smart_exam');
    } catch (err) {
      alert(`按手册题型智能组卷失败：${err.message}`);
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = '⚡ 一键按此题型智能组卷';
      }
    }
  }

  async function assembleExamFromNodeBank() {
    const selectedQuestionIds = Array.from(currentNodeBankState.selectedIds);
    const node = currentNodeBankState.node;
    if (!selectedQuestionIds.length || !node) {
      alert('请至少勾选 1 道题目。');
      return;
    }
    const btn = $('nodeBankAssembleExamBtn');
    btn.disabled = true;
    btn.textContent = '正在组卷并生成标准试卷...';
    try {
      const res = await apiFetch('/api/v1/exams/assemble-manual', {
        method: 'POST',
        body: JSON.stringify({
          studentId: state.studentId || '',
          stage: node.stage,
          gradeLabel: state.profile.gradeLabel || (node.stage === 'junior' ? '初中' : '高中'),
          subjectKey: node.subjectKey,
          selectedNodeIds: [node.nodeId],
          selectedQuestionIds,
          exactSelectedOnly: true,
          examTitle: `考点消灯 · 【${node.title.slice(0, 24)}】精选组卷`,
          durationMinutes: Math.max(30, Math.min(120, selectedQuestionIds.length * 8))
        })
      });
      $('nodeBankDrawerBackdrop').classList.add('hidden');
      currentExam = res.exam;
      currentExamWarnings = res.insufficientWarnings || [];
      switchMainView('viewPhase2Preview');
      renderAssembledExam();
      loadSavedExamsDropdown();
      silentSelfStudyTrack('smart_exam');
    } catch (err) {
      alert(`按节点勾选题组卷失败：${err.message}`);
    } finally {
      updateNodeBankSelectedCounter();
    }
  }

  let kbShowcaseLoadedOnce = false;

  async function loadKbShowcase(isReverseSearch = false) {
    const body = $('kbShowcaseResultsBody');
    const hintBox = $('kbReverseHintBox');
    if (!body) return;
    kbShowcaseLoadedOnce = true;

    const gradeEl = $('kbFilterGradeSelect');
    const subjEl = $('kbFilterSubjectSelect');
    const catEl = $('kbFilterCategorySelect');
    const kwEl = $('kbFilterKeywordInput');
    const keyword = (kwEl?.value || '').trim();

    let grade = gradeEl?.value || 'all';
    let subjectKey = subjEl?.value || 'all';
    const kbCategory = catEl?.value || 'all';

    // 反查模式：若输入新知识点关键词且未显式限定唯一筛选，允许后端跨全库自动定位最优年级与学科
    if (isReverseSearch && keyword) {
      grade = 'all';
      subjectKey = 'all';
    }

    body.innerHTML = '<div class="notice-box">正在从云端教研库检索精品讲义与经典题型...</div>';
    try {
      const qs = new URLSearchParams({
        grade,
        subjectKey,
        kbCategory,
        keyword,
        autoApply: isReverseSearch ? '1' : '0',
        limit: '16'
      });
      const data = await apiFetch(`/api/v1/knowledge/showcase?${qs.toString()}`);

      if (data.reverseMatch && isReverseSearch) {
        if (gradeEl && data.reverseMatch.gradeLabel) gradeEl.value = data.reverseMatch.gradeLabel;
        if (subjEl && data.reverseMatch.subjectKey) subjEl.value = data.reverseMatch.subjectKey;
      }

      if (data.reverseMatch && hintBox) {
        const sugs = (data.reverseSuggestions || []).map(s =>
          `<button type="button" class="btn btn-outline btn-sm" data-kb-apply-match="${escapeHtml(s.gradeLabel)}|${escapeHtml(s.subjectKey)}" data-kb-kw="${escapeHtml(s.title)}">${escapeHtml(s.gradeLabel)} · ${escapeHtml(s.subjectLabel)} · ${escapeHtml(s.title.slice(0, 18))}</button>`
        ).join(' ');
        hintBox.classList.remove('hidden');
        hintBox.innerHTML = `
          <div><strong>🎯 知识点/题型反查自动定位：</strong>已为您匹配【<strong>${escapeHtml(data.reverseMatch.gradeLabel)} · ${escapeHtml(data.reverseMatch.subjectLabel)}</strong>】 · ${escapeHtml(data.reverseMatch.chapterTitle)} · ${escapeHtml(data.reverseMatch.title)}</div>
          ${sugs ? `<div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:6px; align-items:center;"><span style="font-size:12px; color:var(--muted);">同关键词其他匹配学段/专题：</span>${sugs}</div>` : ''}
        `;
      } else if (hintBox) {
        hintBox.classList.add('hidden');
        hintBox.innerHTML = '';
      }

      const docs = data.kbDocs || [];
      const qsList = data.classicQuestions || [];
      if (!docs.length && !qsList.length) {
        body.innerHTML = '<div class="notice-box">当前筛选条件下暂无已入库讲义或例题，可切换“全部年级 / 全部学科”或换一个题型关键词。</div>';
        return;
      }

      const docsHtml = docs.length ? `
        <h4 style="margin:6px 0 8px; color:var(--primary);">📖 精品专题讲义与方法梳理（${docs.length} 篇）</h4>
        <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(300px,1fr)); gap:10px; margin-bottom:16px;">
          ${docs.map(d => `
            <div class="kb-card" style="background:#fbfdff; border:1px solid #d6e4f7;">
              <div style="display:flex; justify-content:space-between; gap:6px; margin-bottom:4px; flex-wrap:wrap;">
                <span class="badge badge-navy">${escapeHtml(d.stage === 'junior' ? '初中' : '高中')} · ${escapeHtml(d.subjectLabel)}</span>
                <span class="badge badge-gold">${escapeHtml(d.kbCategory)}</span>
              </div>
              <strong style="display:block; color:var(--primary); margin-bottom:4px;">${escapeHtml(d.title)}</strong>
              ${d.manualNodeTitle ? `<div style="font-size:11.5px; color:var(--accent); margin-bottom:6px;">关联手册：${escapeHtml(d.chapterTitle)} · ${escapeHtml(d.manualNodeTitle)}</div>` : ''}
              <details>
                <summary style="cursor:pointer; font-size:12.5px; color:var(--primary); font-weight:600;">展开讲义正文 (${String(d.contentMarkdown || '').length} 字)</summary>
                <div style="margin-top:8px; padding:8px; background:#fff; border-radius:6px; font-size:13px; line-height:1.65; white-space:pre-wrap; max-height:320px; overflow-y:auto;">${escapeHtml(d.contentMarkdown)}</div>
              </details>
            </div>
          `).join('')}
        </div>
      ` : '';

      const qHtml = qsList.length ? `
        <h4 style="margin:6px 0 8px; color:var(--primary);">💎 配套经典真题示例（${qsList.length} 题）</h4>
        <div style="display:flex; flex-direction:column; gap:10px;">
          ${qsList.map((q, idx) => {
            const safeSvg = sanitizeSafeSvg(q.diagramSvg);
            const imgHtml = renderQuestionImageHtml(q.imageUrl);
            const optsHtml = Array.isArray(q.options) && q.options.length
              ? `<div style="font-size:12.5px; color:var(--text); margin:6px 0; padding-left:6px; display:grid; grid-template-columns:repeat(auto-fit,minmax(160px,1fr)); gap:4px 12px;">${q.options.map(o => `<div>${escapeHtml(o)}</div>`).join('')}</div>`
              : '';
            const qLabel = formatManualQuestionLabel({
              seq: idx + 1,
              stage: q.stage,
              subjectKey: q.subjectKey,
              subjectLabel: q.subjectLabel,
              chapterTitle: q.chapterTitle,
              manualNodeTitle: q.manualNodeTitle
            });
            return `
              <div class="practice-row">
                <div style="display:flex; justify-content:space-between; gap:6px; flex-wrap:wrap; margin-bottom:4px;">
                  <strong>${escapeHtml(qLabel)}</strong>
                  <div style="display:flex; gap:6px; align-items:center;">
                    <span class="badge badge-navy">${escapeHtml(q.questionType)}</span>
                    <span class="badge badge-gold">${escapeHtml(q.difficulty)}</span>
                    ${q.manualNodeId ? `<button type="button" class="btn btn-outline btn-sm" data-open-node-bank="${escapeHtml(q.manualNodeId)}">查看同节点题库 →</button>` : ''}
                    ${wrongQuestionButton(q)}
                  </div>
                </div>
                ${isEnglishQuestion(q)
                  ? renderEnglishStemHtml(q, `kb_${idx}`, { safeSvg, imgHtml, fallbackOptsHtml: optsHtml })
                  : `
                    <div style="font-size:13.5px; line-height:1.65; white-space:pre-wrap;">${escapeHtml(q.stem)}</div>
                    ${safeSvg ? `<div class="exam-q-svg">${safeSvg}</div>` : ''}
                    ${imgHtml}
                    ${optsHtml}
                  `}
                <details style="margin-top:6px; font-size:12.5px; color:var(--accent);">
                  <summary style="cursor:pointer; font-weight:600;">${isEnglishQuestion(q) ? '查看精讲 · 译文 · 词汇微讲义' : (isHistoryQuestion(q) ? '查看《六维一体深度解析》· 统编教材溯源' : (isPoliticsQuestion(q) ? '查看《高中政治五维旗舰解析》· 统编教材页码与必背总结' : (hasMathStudy(q) ? '查看《高中数学九维阶梯式深度学习解析》· 前置基石 · 精准SVG · 名师微笔记收藏' : '查看答案与名师拆解')))}</summary>
                  ${isEnglishQuestion(q)
                    ? renderEnglishStudyPanelHtml(q, `kb_${idx}`)
                    : (isHistoryQuestion(q)
                      ? renderHistoryStudyPanelHtml(q, `kb_${idx}`)
                      : (isPoliticsQuestion(q)
                        ? renderPoliticsStudyPanelHtml(q, `kb_${idx}`)
                        : (hasMathStudy(q)
                          ? renderMathStudyPanelHtml(q, `kb_${idx}`)
                          : `
                            <div style="margin-top:6px; padding:8px; background:#f8fafc; border-radius:6px; color:var(--text);">
                              <div><strong>答案：</strong>${renderQuestionAnswer(q.answer)}</div>
                              ${geographyNoteButton(q)}
                              <div style="margin-top:4px;"><strong>解析：</strong>${renderQuestionExplanation(q.analysis || q.explanation)}</div>
                            </div>
                          `)))}
                </details>
              </div>
            `;
          }).join('')}
        </div>
      ` : '';

      body.innerHTML = docsHtml + qHtml;
      renderMathInContainer(body);
    } catch (err) {
      body.innerHTML = `<div class="notice-box warn">检索讲义与经典题型失败：${escapeHtml(err.message)}</div>`;
    }
  }

  function submitPackRetest() {
    if (!currentPack?.nodeId) return;
    const nodeId = currentPack.nodeId;
    const addDone = Math.max(1, Number($('packRetestCompletedInput').value) || 3);
    const addWrong = Math.max(0, Math.min(addDone, Number($('packRetestWrongInput').value) || 0));

    const prev = state.progress[nodeId] || {
      planned_count: 5,
      completed_count: 0,
      wrong_count: 0,
      explained_count: 0,
      consecutive_wrong: 0
    };
    const beforeEv = evaluateNodeProgress(prev);

    const next = {
      planned_count: Math.max(prev.planned_count || 5, (prev.completed_count || 0) + addDone),
      completed_count: (prev.completed_count || 0) + addDone,
      wrong_count: (prev.wrong_count || 0) + addWrong,
      explained_count: (prev.explained_count || 0) + 1,
      consecutive_wrong: addWrong === 0 ? 0 : Math.min(2, addWrong)
    };
    state.progress[nodeId] = next;
    const afterEv = evaluateNodeProgress(next);

    if (beforeEv.light_status === 'red' && afterEv.light_status !== 'red') {
      state.clearedRedCount = (state.clearedRedCount || 0) + 1;
    }

    saveState();
    $('packDrawerBackdrop').classList.add('hidden');
    renderStep2Manual();
    if (afterEv.light_status === 'green' || (beforeEv.light_status === 'red' && afterEv.light_status !== 'red')) {
      openLightweightSharePopup(
        'light_clear',
        currentPack.topicTitle || '专题过关',
        `恭喜完成【${currentPack.topicTitle || '该考点'}】消灯打卡，错误率已降至 ${afterEv.errorRatePct}%（${afterEv.lightLabel}）！`
      );
    } else {
      alert(`消灯复测已入库！\n当前错误率更新为 ${afterEv.errorRatePct}%，状态灯已自动更新为【${afterEv.lightLabel}】。`);
    }
  }

  // ==================== 第 3 步：成长档案、考分曲线与精装定制规划书 ====================
  function aggregateStageStats(stage) {
    const order = bootstrap?.subjectOrder?.[stage] || [];
    let totalRed = 0;
    let totalYellow = 0;
    let totalGreen = 0;
    let totalStarted = 0;
    const redNodes = [];
    const yellowNodes = [];
    const subjectBreakdown = [];

    order.forEach(s => {
      const st = computeSubjectStatsLocal(stage, s.key);
      if (!st) return;
      totalRed += st.redCount;
      totalYellow += st.yellowCount;
      totalGreen += st.greenCount;
      totalStarted += st.startedNodes;
      redNodes.push(...st.redNodes);
      yellowNodes.push(...st.yellowNodes);
      const masteryPct = st.startedNodes > 0 ? st.passRatePct : 65;
      subjectBreakdown.push({ label: s.short, fullLabel: s.label, masteryPct, red: st.redCount, yellow: st.yellowCount, green: st.greenCount });
    });

    const passRatePct = totalStarted > 0 ? Math.round((totalGreen / totalStarted) * 100) : 0;
    return {
      stage,
      redCount: totalRed,
      yellowCount: totalYellow,
      greenCount: totalGreen,
      startedNodes: totalStarted,
      passRatePct,
      redNodes: redNodes.slice(0, 12),
      yellowNodes: yellowNodes.slice(0, 8),
      subjectBreakdown
    };
  }

  async function renderStep3ArchiveAndReport() {
    if (!bootstrap?.catalog) return;
    const p = state.profile;
    const overall = aggregateStageStats(state.manualStage);

    $('archiveBaselineScore').textContent = p.enrollmentCategory === 'graduation_sprint'
      ? `${p.baselineScore} / ${p.localMaxScore}`
      : `${p.targetMasteryLevel}`;
    $('archiveClearedRedCount').textContent = `${state.clearedRedCount || 0} 项`;
    $('archiveOverallPassRate').textContent = `${overall.passRatePct}%`;
    $('archiveExamCount').textContent = `${state.examScores.length} 次`;

    $('examMaxScoreInput').value = p.localMaxScore || (state.manualStage === 'junior' ? 680 : 750);
    if (!$('examDateInput').value) {
      $('examDateInput').value = new Date().toISOString().slice(0, 10);
    }

    renderExamScoresTable();
    renderTrendChart();
    await refreshHardcoverReport(overall);
  }

  function renderExamScoresTable() {
    const tbody = $('examScoreHistoryBody');
    if (!state.examScores.length) {
      tbody.innerHTML = '<tr><td colspan="4" style="color:var(--muted); text-align:center;">暂未录入学校阶段考分数，建议录入月考/期中分数生成成长趋势曲线。</td></tr>';
      return;
    }
    tbody.innerHTML = state.examScores.map((s, idx) => `
      <tr>
        <td><strong>${escapeHtml(s.examName)}</strong><br><span style="font-size:11.5px; color:var(--muted);">${escapeHtml(s.examDate)} · ${escapeHtml(s.examType)}</span></td>
        <td><strong>${s.totalScore}</strong> / ${s.maxScore}</td>
        <td>${escapeHtml(s.rankNote || '--')}</td>
        <td><button type="button" class="btn btn-outline btn-sm" data-del-score="${idx}">删除</button></td>
      </tr>
    `).join('');
  }

  function renderTrendChart() {
    const canvas = $('scoreTrendChart');
    if (!canvas || typeof Chart === 'undefined') return;
    if (trendChartInstance) trendChartInstance.destroy();

    const p = state.profile;
    const sorted = [...state.examScores].sort((a, b) => a.examDate.localeCompare(b.examDate));
    const labels = sorted.length
      ? ['建档基准', ...sorted.map(x => `${x.examDate.slice(5)} ${x.examName.slice(0, 6)}`)]
      : ['建档基准', '第1阶段目标线', '冲刺目标线'];
    const base = Number(p.baselineScore) || 500;
    const target = state.plan?.effectiveTargetScore || Number(p.targetCutoffScore) || base + 60;

    const values = sorted.length
      ? [base, ...sorted.map(x => Number(x.totalScore))]
      : [base, Math.round((base + target) / 2), target];
    const targetLine = labels.map(() => target);

    trendChartInstance = new Chart(canvas.getContext('2d'), {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: '实际考试/阶段分数',
            data: values,
            borderColor: '#1B365D',
            backgroundColor: 'rgba(27, 54, 93, 0.12)',
            borderWidth: 3,
            tension: 0.28,
            fill: true,
            pointRadius: 5,
            pointBackgroundColor: '#1F4E46'
          },
          {
            label: '目标学校录取基准线',
            data: targetLine,
            borderColor: '#B58938',
            borderDash: [6, 5],
            borderWidth: 2,
            pointRadius: 0
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top' }
        },
        scales: {
          y: {
            beginAtZero: false,
            suggestedMin: Math.max(0, Math.min(...values, base) - 40),
            suggestedMax: Number(p.localMaxScore) || Math.max(target + 30, 750)
          }
        }
      }
    });
  }

  function renderRadarChart(subjectBreakdown) {
    const canvas = $('radarGapChart');
    if (!canvas || typeof Chart === 'undefined') return;
    if (radarChartInstance) radarChartInstance.destroy();

    const items = subjectBreakdown.slice(0, 7);
    const labels = items.map(x => x.label);
    const actualData = items.map(x => x.masteryPct);
    const targetData = items.map(() => 88);

    radarChartInstance = new Chart(canvas.getContext('2d'), {
      type: 'radar',
      data: {
        labels,
        datasets: [
          {
            label: '当前手册过关评估(%)',
            data: actualData,
            borderColor: '#1B365D',
            backgroundColor: 'rgba(27, 54, 93, 0.18)',
            borderWidth: 2
          },
          {
            label: '名校目标安全区(%)',
            data: targetData,
            borderColor: '#1F4E46',
            backgroundColor: 'rgba(31, 78, 70, 0.08)',
            borderDash: [5, 4],
            borderWidth: 1.5
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          r: { min: 0, max: 100, ticks: { stepSize: 25 } }
        }
      }
    });
  }

  async function refreshHardcoverReport(precomputedStats = null) {
    const overall = precomputedStats || aggregateStageStats(state.manualStage);
    const p = state.profile;
    try {
      const report = await apiFetch('/api/v1/report/generate', {
        method: 'POST',
        body: JSON.stringify({
          profile: p,
          stats: overall,
          plan: state.plan,
          scores: state.examScores,
          adminPolishedCommentary: state.adminPolishedCommentary
        })
      });

      state.plan = report.plan || state.plan;
      $('repStudentName').textContent = `${p.studentName}（${p.grade}）`;
      $('repRegionTarget').textContent = p.enrollmentCategory === 'graduation_sprint'
        ? `${p.province}${p.city ? '·' + p.city : ''} · ${p.targetSchoolName || '目标校'}`
        : `${p.targetDifficulty} · ${p.targetMasteryLevel}`;
      $('repRhythm').textContent = p.studyRhythm === 'full_time' ? '全脱产每日规划' : `非脱产 ${p.customCycleDays || 7} 天周期`;
      $('repDate').textContent = report.generatedAt;

      const pl = state.plan || {};
      $('repGapSummaryBox').innerHTML = `
        <div><strong>考试满分基数：</strong>${pl.localMaxScore || p.localMaxScore} 分</div>
        <div><strong>当前基准 / 目标线：</strong>${pl.baselineScore ?? p.baselineScore} 分 → <strong style="color:var(--accent)">${pl.effectiveTargetScore ?? p.targetCutoffScore} 分</strong>（目标差额 ${pl.scoreGap ?? 0} 分）</div>
        <div><strong>全科灯态统计：</strong>🟢 已过关 ${overall.greenCount} 项 | 🟡 巩固中 ${overall.yellowCount} 项 | 🔴 未过关 ${overall.redCount} 项 | 已消红灯 ${state.clearedRedCount || 0} 项</div>
        ${pl.artCalculation ? `<div style="margin-top:4px; color:var(--accent);"><strong>艺考公式倒推：</strong>${escapeHtml(pl.artCalculation.formulaDisplay)}</div>` : ''}
      `;

      renderRadarChart(overall.subjectBreakdown);

      const priorityNodes = [...overall.redNodes, ...overall.yellowNodes];
      $('repBattleTableBody').innerHTML = priorityNodes.length
        ? priorityNodes.map(n => `
            <tr>
              <td><strong>[${escapeHtml(n.subjectLabel)}]</strong> ${escapeHtml(n.chapterTitle)} · ${escapeHtml(n.title)}</td>
              <td>${n.progress.planned_count}</td>
              <td>${n.progress.completed_count}</td>
              <td>${n.progress.wrong_count}</td>
              <td>${n.progress.explained_count}</td>
              <td><span class="light-dot ${n.progress.light_status}">${escapeHtml(n.progress.lightLabel)}</span></td>
            </tr>
          `).join('')
        : '<tr><td colspan="6" style="color:var(--muted); text-align:center;">暂无重点红色或黄色预警节点，请在第 2 步录入或通过拍卷测漏触发诊断明细。</td></tr>';

      const taskLines = (pl.dailyTasks || state.tasks || []).map((t, i) => `${i + 1}. ${t.title}（${t.duration || '45分钟'}）`).join('<br>');
      $('repScheduleBox').innerHTML = `<div>${escapeHtml(pl.reminderMode || '每日过关与阶段复盘机制')}</div><div style="margin-top:6px;">${taskLines || '按《考点过关手册》按章推进每日打卡。'}</div>`;
      $('repCommentaryText').textContent = report.commentary;
      $('adminCommentaryTextarea').value = state.adminPolishedCommentary || report.commentary;
    } catch (err) {
      $('repCommentaryText').textContent = `生成报告失败：${err.message}`;
    }
  }

  // ==================== 原生离屏 Canvas 导出高清长图 PNG（无外网 CDN 依赖） ====================
  function wrapTextLines(ctx, text, maxWidth) {
    const paragraphs = String(text || '').split('\n');
    const lines = [];
    for (const para of paragraphs) {
      if (!para.trim()) {
        lines.push('');
        continue;
      }
      let line = '';
      for (const ch of para) {
        if (ctx.measureText(line + ch).width > maxWidth) {
          lines.push(line);
          line = ch;
        } else {
          line += ch;
        }
      }
      if (line) lines.push(line);
    }
    return lines;
  }

  function exportReportLongImage() {
    const p = state.profile;
    const overall = aggregateStageStats(state.manualStage);
    const priorityNodes = [...overall.redNodes, ...overall.yellowNodes].slice(0, 10);
    const commentary = $('repCommentaryText').textContent || '';

    const W = 1080;
    const PAD = 64;
    const CONTENT_W = W - PAD * 2;

    const tmp = document.createElement('canvas').getContext('2d');
    tmp.font = '18px "PingFang SC", "Microsoft YaHei", sans-serif';
    const commentLines = wrapTextLines(tmp, commentary, CONTENT_W - 40);

    const hasRadar = Boolean($('radarGapChart') && $('radarGapChart').width > 0);
    const radarHeight = hasRadar ? 320 : 0;
    const tableHeight = 84 + Math.max(1, priorityNodes.length) * 44;
    const totalH = 380 + radarHeight + tableHeight + commentLines.length * 30 + 360;

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = totalH;
    const ctx = canvas.getContext('2d');

    // 背景与精装装订边框
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, totalH);
    ctx.strokeStyle = '#1B365D';
    ctx.lineWidth = 6;
    ctx.strokeRect(20, 20, W - 40, totalH - 40);
    ctx.strokeStyle = '#B58938';
    ctx.lineWidth = 2;
    ctx.strokeRect(32, 32, W - 64, totalH - 64);

    // 封面抬头
    ctx.fillStyle = '#B58938';
    ctx.font = 'bold 16px "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KAODIAN XIAODENG · ART EXAM TARGETED PLANNING SYSTEM', W / 2, 86);

    ctx.fillStyle = '#1B365D';
    ctx.font = 'bold 34px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('《考点消灯 · 独家升学规划与过关诊断报告》', W / 2, 138);

    ctx.fillStyle = '#475569';
    ctx.font = '18px "PingFang SC", sans-serif';
    ctx.fillText(`学员：${p.studentName} (${p.grade})  |  目标：${p.province}${p.city} · ${p.targetSchoolName || p.targetMasteryLevel}  |  签发：${$('repDate').textContent}`, W / 2, 180);

    ctx.strokeStyle = '#B58938';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(PAD, 204);
    ctx.lineTo(W - PAD, 204);
    ctx.stroke();

    // 1. 学情总览
    let y = 248;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1B365D';
    ctx.font = 'bold 24px "PingFang SC", sans-serif';
    ctx.fillText('一、学情差距定位与关键过关指标', PAD, y);
    y += 20;

    ctx.fillStyle = '#F6F8F7';
    ctx.fillRect(PAD, y, CONTENT_W, 92);
    ctx.fillStyle = '#1F2937';
    ctx.font = '18px "PingFang SC", sans-serif';
    const pl = state.plan || {};
    ctx.fillText(`起步基准 ${pl.baselineScore ?? p.baselineScore} 分  →  文化目标线 ${pl.effectiveTargetScore ?? p.targetCutoffScore} 分（当地满分 ${pl.localMaxScore ?? p.localMaxScore} 分，待提差额 ${pl.scoreGap ?? 0} 分）`, PAD + 20, y + 36);
    ctx.fillText(`红黄绿灯统计：🟢 绿灯过关 ${overall.greenCount} 项  |  🟡 黄灯巩固 ${overall.yellowCount} 项  |  🔴 红灯未过关 ${overall.redCount} 项  |  累计已消红灯 ${state.clearedRedCount || 0} 项`, PAD + 20, y + 70);
    y += 116;

    if (hasRadar) {
      try {
        ctx.drawImage($('radarGapChart'), (W - 460) / 2, y, 460, 290);
        y += radarHeight;
      } catch (_) { /* ignore tainted */ }
    }

    // 2. 红黄绿灯作战表
    ctx.fillStyle = '#1B365D';
    ctx.font = 'bold 24px "PingFang SC", sans-serif';
    ctx.fillText('二、红黄绿灯考点过关作战表（重点清零清单）', PAD, y);
    y += 22;

    ctx.fillStyle = '#EFF2F1';
    ctx.fillRect(PAD, y, CONTENT_W, 42);
    ctx.fillStyle = '#1B365D';
    ctx.font = 'bold 16px "PingFang SC", sans-serif';
    ctx.fillText('学科 / 专题与题型', PAD + 14, y + 27);
    ctx.fillText('计划/完成/错题/讲解', W - PAD - 360, y + 27);
    ctx.fillText('状态灯', W - PAD - 140, y + 27);
    y += 42;

    if (!priorityNodes.length) {
      ctx.fillStyle = '#5C6773';
      ctx.font = '16px "PingFang SC", sans-serif';
      ctx.fillText('暂未检出红色/黄色预警节点，继续按计划推进手册打卡即可。', PAD + 14, y + 28);
      y += 44;
    } else {
      priorityNodes.forEach((n, i) => {
        ctx.fillStyle = i % 2 === 0 ? '#FFFFFF' : '#FAFBFB';
        ctx.fillRect(PAD, y, CONTENT_W, 42);
        ctx.fillStyle = '#1F2937';
        ctx.font = '15px "PingFang SC", sans-serif';
        const titleTxt = `[${n.subjectLabel}] ${n.title}`.slice(0, 34);
        ctx.fillText(titleTxt, PAD + 14, y + 27);
        const statTxt = `${n.progress.planned_count} / ${n.progress.completed_count} / ${n.progress.wrong_count} / ${n.progress.explained_count}`;
        ctx.fillText(statTxt, W - PAD - 335, y + 27);
        ctx.fillStyle = n.progress.light_status === 'red' ? '#C84B4B' : '#C98A1B';
        ctx.font = 'bold 15px "PingFang SC", sans-serif';
        ctx.fillText(n.progress.lightLabel, W - PAD - 150, y + 27);
        y += 42;
      });
    }

    // 3. 名师评语
    y += 40;
    ctx.fillStyle = '#1B365D';
    ctx.font = 'bold 24px "PingFang SC", sans-serif';
    ctx.fillText('三、系统学情总评与下阶段行动处方', PAD, y);
    y += 18;

    const boxH = Math.max(120, commentLines.length * 30 + 36);
    ctx.fillStyle = '#FAF8F2';
    ctx.fillRect(PAD, y, CONTENT_W, boxH);
    ctx.strokeStyle = '#E5DEC9';
    ctx.lineWidth = 1;
    ctx.strokeRect(PAD, y, CONTENT_W, boxH);

    ctx.fillStyle = '#2A3138';
    ctx.font = '18px "PingFang SC", sans-serif';
    commentLines.forEach((line, idx) => {
      ctx.fillText(line, PAD + 20, y + 36 + idx * 30);
    });
    y += boxH + 40;

    // 签章与红色系统圆章
    ctx.fillStyle = '#5C6773';
    ctx.font = '17px "PingFang SC", sans-serif';
    ctx.fillText('主规划导师签字：_______________________', PAD, y + 30);
    ctx.fillText('家长 / 学员确认：_______________________', PAD, y + 66);
    ctx.fillText('考点消灯｜自主提分规划与学习效果检测系统 (mrxu.uk)', PAD, y + 102);

    const sealX = W - PAD - 90;
    const sealY = y + 52;
    ctx.save();
    ctx.translate(sealX, sealY);
    ctx.rotate(-0.22);
    ctx.strokeStyle = 'rgba(196, 40, 40, 0.88)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(196, 40, 40, 0.88)';
    ctx.textAlign = 'center';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('★', 0, -22);
    ctx.font = 'bold 14px "PingFang SC", sans-serif';
    ctx.fillText('考点消灯', 0, 2);
    ctx.fillText('靶向过关系统', 0, 22);
    ctx.fillText('诊断专用章', 0, 42);
    ctx.restore();

    // 斜向全屏防伪水印
    ctx.save();
    ctx.fillStyle = 'rgba(27, 54, 93, 0.08)';
    ctx.font = 'bold 18px "PingFang SC", sans-serif';
    for (let wy = 140; wy < totalH; wy += 240) {
      for (let wx = 40; wx < W; wx += 420) {
        ctx.save();
        ctx.translate(wx, wy);
        ctx.rotate(-0.4);
        ctx.fillText(WATERMARK_TEXT, 0, 0);
        ctx.restore();
      }
    }
    ctx.restore();

    const a = document.createElement('a');
    a.download = `铭师升学规划诊断报告_${p.studentName || '学员'}_${new Date().toISOString().slice(0, 10)}.png`;
    a.href = canvas.toDataURL('image/png');
    a.click();
  }

  // ==================== 模块 3：自助与 AI 智能组卷中心 ====================
  const checkedExamNodes = new Set();

  function initExamCenterView() {
    if (!bootstrap?.catalog) return;
    if (!$('examStageSelect').dataset.inited) {
      $('examStageSelect').value = state.manualStage === 'junior' ? 'junior' : 'senior';
      $('examStageSelect').dataset.inited = '1';
      renderExamSubjectOptions();
      $('examSubjectSelect').value = state.manualSubject || 'math';
    } else {
      renderExamNodeChecklist();
    }
    loadSavedExamsDropdown();
    if (currentExam) renderAssembledExam();
  }

  function renderExamSubjectOptions() {
    if (!bootstrap?.subjectOrder) return;
    const stage = $('examStageSelect').value === 'junior' ? 'junior' : 'senior';
    const order = bootstrap.subjectOrder[stage] || [];
    const cur = $('examSubjectSelect').value;
    $('examSubjectSelect').innerHTML = order
      .map(s => `<option value="${escapeHtml(s.key)}">${escapeHtml(s.label)}</option>`)
      .join('');
    if (order.some(s => s.key === cur)) $('examSubjectSelect').value = cur;
    checkedExamNodes.clear();
    renderExamNodeChecklist();
  }

  function renderExamNodeChecklist() {
    const stage = $('examStageSelect').value === 'junior' ? 'junior' : 'senior';
    const subjKey = $('examSubjectSelect').value || 'math';
    const subj = bootstrap?.catalog?.[stage]?.[subjKey];
    const container = $('examNodeChecklist');
    if (!subj || !container) return;

    const kw = ($('examNodeSearchInput').value || '').trim().toLowerCase();
    const blocks = (subj.chapters || []).map(ch => {
      const items = (ch.items || []).filter(it => !kw || it.title.toLowerCase().includes(kw) || ch.title.toLowerCase().includes(kw));
      if (!items.length) return '';
      const itemsHtml = items.map(it => {
        const ev = evaluateNodeProgress(state.progress[it.nodeId], it.defaultPlannedCount);
        const dot = ev.light_status === 'red' ? '🔴 ' : (ev.light_status === 'yellow' ? '🟡 ' : (ev.light_status === 'green' ? '🟢 ' : ''));
        return `
          <label class="node-check-label">
            <input type="checkbox" data-exam-node="${escapeHtml(it.nodeId)}" ${checkedExamNodes.has(it.nodeId) ? 'checked' : ''}>
            <span>${dot}${escapeHtml(it.title)}</span>
          </label>
        `;
      }).join('');
      return `
        <div class="node-check-chapter">
          <div class="node-check-chapter-title">${escapeHtml(ch.title)}（${items.length}）</div>
          <div class="node-check-items">${itemsHtml}</div>
        </div>
      `;
    }).join('');
    container.innerHTML = blocks || '<div style="color:var(--muted); font-size:12.5px;">暂无匹配题型节点</div>';
  }

  function selectWeakManualNodesForExam() {
    const stage = $('examStageSelect').value === 'junior' ? 'junior' : 'senior';
    const subjKey = $('examSubjectSelect').value || 'math';
    const subj = bootstrap?.catalog?.[stage]?.[subjKey];
    if (!subj) return;
    checkedExamNodes.clear();
    let count = 0;
    subj.chapters.forEach(ch => {
      ch.items.forEach(it => {
        const ev = evaluateNodeProgress(state.progress[it.nodeId], it.defaultPlannedCount);
        if (ev.light_status === 'red' || ev.light_status === 'yellow') {
          checkedExamNodes.add(it.nodeId);
          count += 1;
        }
      });
    });
    renderExamNodeChecklist();
    if (!count) {
      alert('当前所选学科暂未标记红黄灯薄弱节点；您可以先到第 2 步标记薄弱项，或直接不勾选节点按全科抽题组卷。');
    }
  }

  async function loadSavedExamsDropdown() {
    if (!accessCode) return;
    try {
      const res = await apiFetch('/api/v1/exams/list');
      const list = res.exams || [];
      const sel = $('savedExamsSelect');
      if (!list.length) {
        sel.innerHTML = '<option value="">云端暂无历史试卷，完成组卷后将自动存档</option>';
        return;
      }
      sel.innerHTML = list.map(e =>
        `<option value="${escapeHtml(e.exam_id)}">[${e.mode === 'ai_nl' ? 'AI' : '手动'}] ${escapeHtml(e.title)}（${e.total_score}分 · ${escapeHtml(e.created_at.slice(0, 16))}）</option>`
      ).join('');
    } catch (_) { /* optional */ }
  }

  async function loadSavedExamById() {
    const examId = $('savedExamsSelect').value;
    if (!examId) return;
    try {
      const res = await apiFetch(`/api/v1/exams/detail?examId=${encodeURIComponent(examId)}`);
      if (!res?.exam?.questions) throw new Error('试卷数据为空');
      currentExam = res.exam;
      currentExamWarnings = res.insufficientWarnings || [];
      renderAssembledExam();
    } catch (err) {
      alert(`调取云端试卷失败：${err.message}`);
    }
  }

  function updateExamQuotaSummaryChip() {
    const chip = $('examQuotaSummaryChip');
    if (!chip) return;
    const b = Math.max(0, Number($('examBasicCountInput')?.value) || 0);
    const m = Math.max(0, Number($('examMediumCountInput')?.value) || 0);
    const h = Math.max(0, Number($('examHardCountInput')?.value) || 0);
    const c = Math.max(0, Number($('examChoiceCountInput')?.value) || 0);
    const bl = Math.max(0, Number($('examBlankCountInput')?.value) || 0);
    const f = Math.max(0, Number($('examFreeCountInput')?.value) || 0);
    const diffTotal = b + m + h;
    const typeTotal = c + bl + f;
    const alignHint = typeTotal > 0 && diffTotal !== typeTotal
      ? `（题型总数 ${typeTotal} 与难度总数 ${diffTotal} 不等，出题时将严格保证 ${typeTotal} 道题型数量并按比例匹配难度）`
      : '';
    chip.textContent = `配额预览：难度合计 ${diffTotal} 题（基础 ${b} / 中等 ${m} / 压轴 ${h}） · 题型合计 ${typeTotal} 题（选择 ${c} / 填空 ${bl} / 大题 ${f}）${alignHint}`;
  }

  async function generateManualExam() {
    const counts = {
      basic: Math.max(0, Number($('examBasicCountInput').value) || 0),
      medium: Math.max(0, Number($('examMediumCountInput').value) || 0),
      hard: Math.max(0, Number($('examHardCountInput').value) || 0)
    };
    const typeCounts = {
      choice: Math.max(0, Number($('examChoiceCountInput')?.value) || 0),
      blank: Math.max(0, Number($('examBlankCountInput')?.value) || 0),
      free: Math.max(0, Number($('examFreeCountInput')?.value) || 0)
    };
    if ((counts.basic + counts.medium + counts.hard <= 0) && (typeCounts.choice + typeCounts.blank + typeCounts.free <= 0)) {
      alert('请至少设置大于 0 的题目数量（选择题 / 填空题 / 大题或基础 / 中等 / 压轴）。');
      return;
    }
    const btn = $('generateManualExamBtn');
    btn.disabled = true;
    btn.textContent = '抽题组卷并校验题库中...';
    try {
      const res = await apiFetch('/api/v1/exams/assemble-manual', {
        method: 'POST',
        body: JSON.stringify({
          studentId: state.studentId || '',
          stage: $('examStageSelect').value,
          gradeLabel: $('examGradeSelect').value,
          subjectKey: $('examSubjectSelect').value,
          selectedNodeIds: Array.from(checkedExamNodes),
          counts,
          typeCounts,
          examTitle: $('examCustomTitleInput').value.trim(),
          durationMinutes: Number($('examDurationInput').value) || 90
        })
      });
      currentExam = res.exam;
      currentExamWarnings = res.insufficientWarnings || [];
      renderAssembledExam();
      loadSavedExamsDropdown();
      silentSelfStudyTrack('smart_exam');
    } catch (err) {
      alert(`手动组卷失败：${err.message}`);
    } finally {
      btn.disabled = false;
      btn.textContent = '按手册勾选题型智能抽题组卷 →';
    }
  }

  async function generateAiExam() {
    const promptText = $('aiExamPromptInput').value.trim();
    if (!promptText) {
      alert('请先输入一句话组卷要求，例如：“高二数学第一学期期中考试试卷，中等偏难”。');
      return;
    }
    const btn = $('generateAiExamBtn');
    btn.disabled = true;
    btn.textContent = '✨ AI 规划试卷结构与抽题中...';
    try {
      const cVal = $('aiExamChoiceCountInput')?.value?.trim();
      const bVal = $('aiExamBlankCountInput')?.value?.trim();
      const fVal = $('aiExamFreeCountInput')?.value?.trim();
      const hasCustomType = cVal !== '' || bVal !== '' || fVal !== '';
      const typeCounts = hasCustomType ? {
        choice: Math.max(0, Number(cVal || 0)),
        blank: Math.max(0, Number(bVal || 0)),
        free: Math.max(0, Number(fVal || 0))
      } : null;

      const res = await apiFetch('/api/v1/exams/assemble-ai', {
        method: 'POST',
        body: JSON.stringify({
          studentId: state.studentId || '',
          promptText,
          fallbackStage: $('examStageSelect').value || state.manualStage,
          fallbackSubjectKey: $('examSubjectSelect').value || state.manualSubject,
          typeCounts
        })
      });
      currentExam = res.exam;
      currentExamWarnings = res.insufficientWarnings || [];
      if (res.blueprint) {
        const tc = res.blueprint.typeCounts;
        const typeDesc = tc ? ` · 题型（选择 ${tc.choice} / 填空 ${tc.blank} / 大题 ${tc.free}）` : '';
        currentExamWarnings.unshift({
          message: `✨ AI 结构识别结果：学段【${res.blueprint.gradeLabel}】 · 学科【${res.blueprint.subjectLabel}】 · 难度【${res.blueprint.difficultyProfile}】 · 命中《过关手册》节点 ${res.blueprint.matchedNodeCount} 个（基础 ${res.blueprint.counts.basic} / 中等 ${res.blueprint.counts.medium} / 压轴 ${res.blueprint.counts.hard}${typeDesc}）。`
        });
      }
      renderAssembledExam();
      loadSavedExamsDropdown();
      silentSelfStudyTrack('smart_exam');
    } catch (err) {
      alert(`AI 智能组卷失败：${err.message}`);
    } finally {
      btn.disabled = false;
      btn.textContent = '✨ AI 自动识别结构并智能组卷 →';
    }
  }

  async function swapSingleExamQuestion(qIdx) {
    if (!currentExam?.questions?.[qIdx]) return;
    const curQ = currentExam.questions[qIdx];
    try {
      const res = await apiFetch('/api/v1/exams/swap-question', {
        method: 'POST',
        body: JSON.stringify({
          examId: currentExam.examId,
          stage: currentExam.stage,
          subjectKey: currentExam.subjectKey,
          currentQuestion: curQ,
          excludeQuestionIds: currentExam.questions.map(q => q.qId)
        })
      });
      if (res?.question) {
        currentExam.questions[qIdx] = res.question;
        renderAssembledExam();
      }
    } catch (err) {
      alert(`换一题失败：${err.message}`);
    }
  }

  function renderAssembledExam() {
    if (!currentExam) return;
    $('examResultToolbar').classList.remove('hidden');
    $('examPaperSheet').classList.remove('hidden');

    const warnBox = $('examShortageAlertBox');
    if (currentExamWarnings.length > 0) {
      warnBox.innerHTML = currentExamWarnings.map(w => `<div>• ${escapeHtml(w.message)}</div>`).join('');
      warnBox.classList.remove('hidden');
    } else {
      warnBox.classList.add('hidden');
    }

    const isTeacher = examViewMode === 'teacher';
    const isAnswerBook = examViewMode === 'answer_book';
    $('examViewStudentBtn').className = `btn btn-sm ${examViewMode === 'student' ? 'btn-primary' : 'btn-outline'}`;
    if ($('examViewAnswerBookBtn')) {
      $('examViewAnswerBookBtn').className = `btn btn-sm ${isAnswerBook ? 'btn-primary' : 'btn-outline'}`;
    }
    $('examViewTeacherBtn').className = `btn btn-sm ${isTeacher ? 'btn-accent' : 'btn-outline'}`;

    const modeBadge = isTeacher
      ? '【老师讲评版 · 每题紧跟答案与解析】'
      : (isAnswerBook ? '【集中答案册版 · 卷尾统一附答案】' : '【学生测试版 · 纯题无答案】');
    const titleSuffix = isTeacher ? '（老师讲评版）' : (isAnswerBook ? '（含卷尾答案册）' : '');
    $('examPaperMainTitle').textContent = `${currentExam.title} ${titleSuffix}`.trim();
    $('examPaperMetaRow').textContent = `${modeBadge} | 年级学科：${currentExam.gradeLabel} · ${currentExam.subjectLabel} | 考试时长：${currentExam.durationMinutes} 分钟 | 满分：${currentExam.totalScore} 分`;

    const secScores = { '选择': 0, '填空': 0, '解答': 0 };
    (currentExam.questions || []).forEach(q => {
      if (q.questionType === '选择') secScores['选择'] += Number(q.score || 0);
      else if (q.questionType === '填空') secScores['填空'] += Number(q.score || 0);
      else secScores['解答'] += Number(q.score || 0);
    });
    $('examScoreTableBody').innerHTML = `
      <tr>
        <td><strong>满分 / 得分</strong></td>
        <td>${secScores['选择']} 分 / ____</td>
        <td>${secScores['填空']} 分 / ____</td>
        <td>${secScores['解答']} 分 / ____</td>
        <td><strong>${currentExam.totalScore} 分</strong></td>
        <td>________</td>
        <td>________</td>
      </tr>
    `;

    let lastSectionType = '';
    const sectionTitles = { '选择': '一、选择题', '填空': '二、填空题', '解答': '三、解答与综合应用题' };
    const html = (currentExam.questions || []).map((q, idx) => {
      const secKey = (q.questionType === '选择' || q.questionType === '填空') ? q.questionType : '解答';
      const banner = secKey !== lastSectionType
        ? `<div class="exam-section-banner">${sectionTitles[secKey]}</div>`
        : '';
      lastSectionType = secKey;

      const optionsHtml = Array.isArray(q.options) && q.options.length > 0
        ? `<div class="exam-options-grid">${q.options.map(opt => `<div>${escapeHtml(opt)}</div>`).join('')}</div>`
        : (!isTeacher && secKey === '解答' ? '<div class="exam-answer-space"></div>' : '');

      const mappingHtml = `
        <div style="margin-top:6px; font-size:12px; color:var(--primary);">
          <strong>【《过关手册》映射标签】</strong>${escapeHtml(q.chapterTitle || currentExam.subjectLabel)} → ${escapeHtml(q.manualNodeTitle || '综合题型')}（难度：${escapeHtml(q.difficulty)}${q.needsBankReplenish ? ' · ⚠️ 待补充原题' : ''}）
        </div>
      `;
      const teacherBox = isTeacher
        ? (isEnglishQuestion(q, currentExam.subjectKey)
            ? renderEnglishStudyPanelHtml(q, `exam_${q.no}`, { subjectKey: currentExam.subjectKey, mappingHtml })
            : (isHistoryQuestion(q, currentExam.subjectKey)
              ? renderHistoryStudyPanelHtml(q, `exam_${q.no}`, { subjectKey: currentExam.subjectKey, mappingHtml })
              : (isPoliticsQuestion(q, currentExam.subjectKey)
                ? renderPoliticsStudyPanelHtml(q, `exam_${q.no}`, { subjectKey: currentExam.subjectKey, mappingHtml })
                : (hasMathStudy(q, currentExam.subjectKey, currentExam.stage)
                  ? renderMathStudyPanelHtml(q, `exam_${q.no}`, { subjectKey: currentExam.subjectKey, mappingHtml })
                  : `
                    <div class="teacher-analysis-box">
                      ${geographyNoteButton(q, currentExam)}
                      <div><strong>【参考答案】</strong>${renderQuestionAnswer(q.answer)}</div>
                      <div style="margin-top:4px;"><strong>【精讲解析】</strong>${renderQuestionExplanation(q.analysis || q.explanation)}</div>
                      <div style="margin-top:4px; font-size:12px; color:var(--primary);">
                        <strong>【《过关手册》映射标签】</strong>${escapeHtml(q.chapterTitle || currentExam.subjectLabel)} → ${escapeHtml(q.manualNodeTitle || '综合题型')}（难度：${escapeHtml(q.difficulty)}${q.needsBankReplenish ? ' · ⚠️ 待补充原题' : ''}）
                      </div>
                    </div>
                  `))))
        : '';

      const safeSvg = sanitizeSafeSvg(q.diagramSvg);
      const svgBlock = safeSvg ? `<div class="exam-q-svg">${safeSvg}</div>` : '';
      const imgBlock = renderQuestionImageHtml(q.imageUrl || q.image_url);
      const qHumanHead = formatManualQuestionLabel({
        seq: q.no,
        stage: q.stage || currentExam.stage,
        subjectKey: q.subjectKey || currentExam.subjectKey,
        gradeLabel: currentExam.gradeLabel,
        subjectLabel: currentExam.subjectLabel,
        chapterTitle: q.chapterTitle || currentExam.subjectLabel,
        manualNodeTitle: q.manualNodeTitle || '综合题型'
      });

      return `
        ${banner}
        <div class="exam-question-card">
          <div class="exam-q-head">
            <div>
              <strong>${escapeHtml(qHumanHead)}</strong>
              <span class="badge badge-navy" style="margin-left:6px;">${escapeHtml(q.difficulty)} · ${q.score}分</span>
              ${q.reviewStatus === 'unreviewed' ? '<span class="badge badge-gold" style="margin-left:6px;">待老师复核</span>' : ''}
              ${q.needsBankReplenish ? '<span class="badge badge-yellow">储备补位</span>' : ''}
            </div>
            <div>${wrongQuestionButton(q, currentExam)} <button type="button" class="btn btn-outline btn-sm no-print" data-swap-q="${idx}">🔄 换一题</button></div>
          </div>
          ${isEnglishQuestion(q, currentExam.subjectKey)
            ? renderEnglishStemHtml(q, `exam_${q.no}`, { safeSvg, imgHtml: imgBlock, fallbackOptsHtml: optionsHtml, isExamStemClass: true })
            : `
              <div class="exam-q-stem">${escapeHtml(q.stem)}</div>
              ${svgBlock}
              ${imgBlock}
              ${optionsHtml}
            `}
          ${teacherBox}
        </div>
      `;
    }).join('');

    $('examQuestionsList').innerHTML = html;
    renderMathInContainer($('examQuestionsList'));

    const answerBookWrap = $('examAnswerBookWrap');
    if (answerBookWrap) {
      if (isAnswerBook && (currentExam.questions || []).length > 0) {
        answerBookWrap.classList.remove('hidden');
        answerBookWrap.innerHTML = `
          <div class="exam-answer-book-head">
            <span>📘 卷尾集中参考答案册 · ${escapeHtml(currentExam.title)}</span>
            <span class="badge badge-navy">共 ${currentExam.questions.length} 题 · 配套《考点过关手册》</span>
          </div>
          ${(currentExam.questions || []).map(q => `
            <div class="exam-answer-book-item">
              <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap; margin-bottom:4px;">
                <strong>第 ${q.no} 题 · ${escapeHtml(q.chapterTitle || currentExam.subjectLabel)} · ${escapeHtml(q.manualNodeTitle || '综合题型')}</strong>
                ${wrongQuestionButton(q, currentExam)}
                <span class="badge badge-gold">${escapeHtml(q.difficulty)} · ${q.score}分</span>
              </div>
              ${isEnglishQuestion(q, currentExam.subjectKey)
                ? renderEnglishStudyPanelHtml(q, `ansbook_${q.no}`, { subjectKey: currentExam.subjectKey })
                : (isHistoryQuestion(q, currentExam.subjectKey)
                  ? renderHistoryStudyPanelHtml(q, `ansbook_${q.no}`, { subjectKey: currentExam.subjectKey })
                  : (isPoliticsQuestion(q, currentExam.subjectKey)
                    ? renderPoliticsStudyPanelHtml(q, `ansbook_${q.no}`, { subjectKey: currentExam.subjectKey })
                    : (hasMathStudy(q, currentExam.subjectKey, currentExam.stage)
                      ? renderMathStudyPanelHtml(q, `ansbook_${q.no}`, { subjectKey: currentExam.subjectKey })
                      : `
                        <div><strong>【参考答案】</strong>${renderQuestionAnswer(q.answer || '略')}</div>
                        ${geographyNoteButton(q, currentExam)}
                        <div style="margin-top:3px; color:#334155;"><strong>【解析要点】</strong>${renderQuestionExplanation(q.analysis || q.explanation || '略')}</div>
                      `)))}
            </div>
          `).join('')}
        `;
        renderMathInContainer(answerBookWrap);
      } else {
        answerBookWrap.classList.add('hidden');
        answerBookWrap.innerHTML = '';
      }
    }
  }

  function exportExamLongImage() {
    if (!currentExam?.questions?.length) return;
    const isTeacher = examViewMode === 'teacher';
    const isAnswerBook = examViewMode === 'answer_book';
    const W = 1080;
    const PAD_L = 88;
    const PAD_R = 54;
    const CONTENT_W = W - PAD_L - PAD_R;

    const tmp = document.createElement('canvas').getContext('2d');
    tmp.font = '18px "PingFang SC", "Microsoft YaHei", sans-serif';

    const blocks = currentExam.questions.map(q => {
      const stemLines = wrapTextLines(tmp, `第 ${q.no} 题（${q.difficulty} · ${q.score}分）  ${q.stem}`, CONTENT_W - 12);
      const optLines = (q.options || []).flatMap(o => wrapTextLines(tmp, `    ${o}`, CONTENT_W - 24));
      const teacherLines = isTeacher
        ? [
            ...wrapTextLines(tmp, `【答案】${q.answer}`, CONTENT_W - 24),
            ...wrapTextLines(tmp, `【解析】${explanationForCanvas(q.analysis || q.explanation)}`, CONTENT_W - 24),
            ...wrapTextLines(tmp, `【手册标签】${q.chapterTitle || currentExam.subjectLabel} → ${q.manualNodeTitle}`, CONTENT_W - 24)
          ]
        : [];
      const h = 24 + (stemLines.length + optLines.length) * 28 + (isTeacher ? (teacherLines.length * 26 + 24) : (q.questionType === '解答' ? 68 : 10));
      return { q, stemLines, optLines, teacherLines, h };
    });

    const ansBookLines = isAnswerBook
      ? currentExam.questions.flatMap(q => [
          ...wrapTextLines(tmp, `第 ${q.no} 题（${q.manualNodeTitle || '综合'}）：【答案】${q.answer}`, CONTENT_W - 24),
          ...wrapTextLines(tmp, `   【解析】${explanationForCanvas(q.analysis || q.explanation)}`, CONTENT_W - 24)
        ])
      : [];
    const ansBookH = isAnswerBook ? (64 + ansBookLines.length * 26) : 0;

    const totalH = 290 + blocks.reduce((a, b) => a + b.h, 0) + ansBookH + 120;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = totalH;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, totalH);

    // 左侧标准 A4 装订密封线
    ctx.strokeStyle = '#64748B';
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(64, 30);
    ctx.lineTo(64, totalH - 30);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.save();
    ctx.translate(36, Math.min(720, totalH / 2));
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#475569';
    ctx.font = '15px "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('班级：___________    姓名：___________    学号：___________    密 封 线 内 请 勿 答 题', 0, 0);
    ctx.restore();

    // 试卷抬头
    ctx.fillStyle = '#1B365D';
    ctx.textAlign = 'center';
    ctx.font = 'bold 28px "PingFang SC", sans-serif';
    const pngSuffix = isTeacher ? '（老师讲评版）' : (isAnswerBook ? '（集中答案册版）' : '（学生测试版）');
    ctx.fillText(`${currentExam.title}${pngSuffix}`, (PAD_L + W - PAD_R) / 2, 76);

    ctx.fillStyle = '#5C6773';
    ctx.font = '16px "PingFang SC", sans-serif';
    ctx.fillText(`时长：${currentExam.durationMinutes} 分钟   总分：${currentExam.totalScore} 分   得分：_______   复核：_______`, (PAD_L + W - PAD_R) / 2, 114);

    ctx.strokeStyle = '#1B365D';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(PAD_L, 136);
    ctx.lineTo(W - PAD_R, 136);
    ctx.stroke();

    let y = 178;
    ctx.textAlign = 'left';
    blocks.forEach(b => {
      ctx.fillStyle = '#111827';
      ctx.font = '18px "PingFang SC", sans-serif';
      b.stemLines.forEach(ln => {
        ctx.fillText(ln, PAD_L, y);
        y += 28;
      });
      ctx.fillStyle = '#334155';
      b.optLines.forEach(ln => {
        ctx.fillText(ln, PAD_L, y);
        y += 28;
      });
      if (isTeacher && b.teacherLines.length > 0) {
        const boxH = b.teacherLines.length * 26 + 16;
        ctx.fillStyle = '#F2F8F5';
        ctx.fillRect(PAD_L, y - 10, CONTENT_W, boxH);
        ctx.fillStyle = '#1F4E46';
        ctx.font = '16px "PingFang SC", sans-serif';
        let ty = y + 14;
        b.teacherLines.forEach(ln => {
          ctx.fillText(ln, PAD_L + 12, ty);
          ty += 26;
        });
        y += boxH + 10;
      } else {
        y += (b.q.questionType === '解答' ? 68 : 14);
      }
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(PAD_L, y - 6);
      ctx.lineTo(W - PAD_R, y - 6);
      ctx.stroke();
      y += 22;
    });

    if (isAnswerBook && ansBookLines.length > 0) {
      y += 12;
      ctx.fillStyle = '#1B365D';
      ctx.font = 'bold 20px "PingFang SC", sans-serif';
      ctx.fillText('【卷尾集中参考答案册】', PAD_L, y);
      y += 30;
      const boxH = ansBookLines.length * 26 + 16;
      ctx.fillStyle = '#F6F9F8';
      ctx.fillRect(PAD_L, y - 10, CONTENT_W, boxH);
      ctx.fillStyle = '#1F4E46';
      ctx.font = '15.5px "PingFang SC", sans-serif';
      let ay = y + 14;
      ansBookLines.forEach(ln => {
        ctx.fillText(ln, PAD_L + 12, ay);
        ay += 26;
      });
    }

    // 全屏防伪水印
    ctx.save();
    ctx.fillStyle = 'rgba(27, 54, 93, 0.08)';
    ctx.font = 'bold 18px "PingFang SC", sans-serif';
    for (let wy = 160; wy < totalH; wy += 240) {
      for (let wx = 90; wx < W; wx += 420) {
        ctx.save();
        ctx.translate(wx, wy);
        ctx.rotate(-0.4);
        ctx.fillText(WATERMARK_TEXT, 0, 0);
        ctx.restore();
      }
    }
    ctx.restore();

    const a = document.createElement('a');
    a.download = `${currentExam.title}_${isTeacher ? '老师讲评版' : (isAnswerBook ? '集中答案册版' : '学生测试版')}.png`;
    a.href = canvas.toDataURL('image/png');
    a.click();
  }

  // ==================== 模块 4：积分钱包、四种服务模式、推广海报与提现 ====================
  const MODE_LABELS = {
    self_study: '自学模式',
    qa_tutoring: '答疑模式',
    periodic_eval: '定期测评模式',
    enrolled_course: '报课模式'
  };

  function getActiveStudentId() {
    if (!state.studentId) {
      state.studentId = 'stu_' + Date.now().toString(36);
      saveState(false);
    }
    return state.studentId;
  }

  async function loadWalletSummary() {
    if (!accessCode || !bootstrap?.d1Enabled) return;
    try {
      const sid = getActiveStudentId();
      const alias = encodeURIComponent(state.profile?.studentName || '新学员');
      walletSummary = await apiFetch(`/api/v1/wallet/summary?studentId=${encodeURIComponent(sid)}&alias=${alias}`);
      updateHeaderWalletButton();
      if (state.activeView === 'viewPhase3Preview') renderWalletView();
    } catch (_) { /* ignore if offline */ }
  }

  function updateHeaderWalletButton() {
    const btn = $('headerWalletBtn');
    if (!btn) return;
    if (!walletSummary) {
      btn.textContent = '💰 积分钱包 · 加载中';
      return;
    }
    const modeLabel = MODE_LABELS[walletSummary.serviceMode] || '自学模式';
    btn.textContent = `💰 积分: ${walletSummary.pointsBalance} · ${modeLabel}`;
  }

  async function silentSelfStudyTrack(moduleKey) {
    if (!accessCode || !bootstrap?.d1Enabled) return;
    if (walletSummary && walletSummary.serviceMode !== 'self_study' && !walletSummary.courseEnabled) return;
    try {
      const res = await apiFetch('/api/v1/wallet/consume', {
        method: 'POST',
        body: JSON.stringify({ studentId: getActiveStudentId(), kind: 'self_study', moduleKey })
      });
      if (walletSummary) walletSummary.pointsBalance = res.balanceAfter;
      updateHeaderWalletButton();
    } catch (_) { /* non-blocking usage tracking */ }
  }

  function initWalletView() {
    loadWalletSummary().then(() => {
      renderWalletView();
      drawReferralPoster();
    });
    updateQaCostPreview();
  }

  let currentShareTrigger = { triggerType: 'manual_share', contextLabel: '' };

  function openLightweightSharePopup(triggerType, contextLabel, customDesc = '') {
    const bd = $('shareRewardPopupBackdrop');
    if (!bd) return;
    currentShareTrigger = { triggerType: triggerType || 'manual_share', contextLabel: contextLabel || '' };
    const isLight = triggerType === 'light_clear';
    $('sharePopupBadge').textContent = isLight ? '🎯 学习打卡熄灯达成' : '📊 诊断规划报告已生成';
    $('sharePopupTitle').textContent = isLight
      ? '成功熄灯过关！分享战果领 +15 积分'
      : '学情诊断报告已就绪！一键分享领 +15 积分';
    $('sharePopupDesc').textContent = customDesc || (isLight
      ? `已完成【${contextLabel || '核心题型'}】巩固复测并升级过关状态灯！`
      : `已生成【${contextLabel || '专属升学规划'}】诊断与靶向消灯清单！`);
    if ($('sharePopupConfirmBtn')) {
      $('sharePopupConfirmBtn').disabled = false;
      $('sharePopupConfirmBtn').textContent = '🎁 一键复制战果链接并领 +15 积分';
    }
    bd.classList.remove('hidden');
  }

  async function claimLightweightShareReward() {
    const btn = $('sharePopupConfirmBtn');
    if (btn) {
      btn.disabled = true;
      btn.textContent = '正在领分并复制链接...';
    }
    try {
      const res = await apiFetch('/api/v1/wallet/share-reward', {
        method: 'POST',
        body: JSON.stringify({
          studentId: getActiveStudentId(),
          triggerType: currentShareTrigger.triggerType,
          contextLabel: currentShareTrigger.contextLabel
        })
      });
      const shareCode = res.inviteCode || walletSummary?.inviteCode || 'MXU';
      const shareUrl = `${window.location.origin}/?ref=${encodeURIComponent(shareCode)}`;
      const shareText = `我在【考点消灯｜自主提分规划与学习效果检测系统】完成了${currentShareTrigger.triggerType === 'light_clear' ? '《过关手册》红灯消灭打卡' : '学情诊断规划'}！邀请码 ${shareCode}（注册即送迎新积分）：${shareUrl}`;
      try {
        await navigator.clipboard.writeText(shareText);
      } catch (_) { /* ignore clipboard permission issues */ }
      await loadWalletSummary();
      $('shareRewardPopupBackdrop').classList.add('hidden');
      alert(`${res.message}\n\n专属分享文案已复制到剪贴板，当前可用积分：${res.balanceAfter} 分。`);
    } catch (err) {
      alert(`分享奖励处理失败：${err.message}`);
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = '🎁 一键复制战果链接并领 +15 积分';
      }
    }
  }

  async function redeemWalletPerk(perkKey) {
    try {
      const contactNote = ($('milkTeaContactInput')?.value || '').trim();
      const res = await apiFetch('/api/v1/wallet/redeem-perk', {
        method: 'POST',
        body: JSON.stringify({
          studentId: getActiveStudentId(),
          perkKey,
          contactNote
        })
      });
      await loadWalletSummary();
      renderWalletView();
      alert(`${res.message}\n当前积分余额：${res.balanceAfter} 分`);
    } catch (err) {
      alert(`权益兑换失败：${err.message}`);
    }
  }

  function renderWalletView() {
    if (!walletSummary) return;
    const w = walletSummary;
    $('walletPointsVal').textContent = `${w.pointsBalance} 分`;
    $('walletModeVal').textContent = MODE_LABELS[w.serviceMode] || '自学模式';
    $('walletCourseVal').textContent = w.courseEnabled ? '已开通（除答疑全免）' : '未开通';
    $('walletInviteCodeVal').textContent = w.inviteCode || '--';
    $('evalFreqSelect').value = w.evalFrequency || 'biweekly';

    document.querySelectorAll('#viewPhase3Preview [data-service-mode]').forEach(card => {
      card.classList.toggle('selected', card.dataset.serviceMode === w.serviceMode);
    });

    const shareUrl = `${window.location.origin}/?ref=${encodeURIComponent(w.inviteCode || '')}`;
    $('inviteShareLinkInput').value = shareUrl;

    const wds = w.withdrawals || [];
    $('walletWithdrawalsBody').innerHTML = wds.length
      ? wds.map(r => {
          const stLabel = r.audit_status === 'approved' ? '<span class="badge badge-green">已审核打款</span>' : (r.audit_status === 'rejected' ? '<span class="badge badge-red">已驳回退分</span>' : '<span class="badge badge-yellow">待审核</span>');
          return `<tr><td><strong>${r.points_amount}分</strong> (¥${r.cash_yuan})</td><td>${escapeHtml(r.admin_note || '--')}</td><td>${stLabel}</td></tr>`;
        }).join('')
      : '<tr><td colspan="3" style="color:var(--muted); text-align:center;">暂无提现记录</td></tr>';

    const led = w.ledger || [];
    $('walletLedgerBody').innerHTML = led.length
      ? led.map(l => {
          const sign = l.delta > 0 ? `<span style="color:var(--green); font-weight:700;">+${l.delta}</span>` : `<span style="color:var(--red); font-weight:700;">${l.delta}</span>`;
          return `<tr><td>${sign}</td><td>${l.balance_after}</td><td>${escapeHtml(l.description)}<br><span style="font-size:11px; color:var(--muted);">${escapeHtml(l.created_at || '')}</span></td></tr>`;
        }).join('')
      : '<tr><td colspan="3" style="color:var(--muted); text-align:center;">暂无收支明细</td></tr>';
  }

  function updateQaCostPreview() {
    const subMode = $('qaSubModeSelect').value;
    const stage = $('qaGradeStageSelect').value;
    const dur = Math.max(10, Math.min(180, Number($('qaDurationInput').value) || 20));
    const base = subMode === 'full_package' ? 30 : 8;
    const extra = Math.max(0, Math.ceil((dur - 15) / 15)) * 4;
    const factor = stage === 'senior' ? 1.2 : 1.0;
    const total = Math.round((base + extra) * factor);
    $('qaCostPreviewText').textContent = `预计扣除：${total} 积分（基础功能 ${base} 分 + 时长加项 ${extra} 分 × 年级系数 ${factor}）`;
  }

  async function switchServiceMode(mode) {
    try {
      const res = await apiFetch('/api/v1/wallet/switch-mode', {
        method: 'POST',
        body: JSON.stringify({
          studentId: getActiveStudentId(),
          serviceMode: mode,
          evalFrequency: $('evalFreqSelect').value
        })
      });
      if (walletSummary) {
        walletSummary.serviceMode = res.serviceMode;
        walletSummary.evalFrequency = res.evalFrequency;
      }
      updateHeaderWalletButton();
      renderWalletView();
    } catch (err) {
      alert(err.message);
    }
  }

  async function executeWalletConsume(payload) {
    try {
      const res = await apiFetch('/api/v1/wallet/consume', {
        method: 'POST',
        body: JSON.stringify({ studentId: getActiveStudentId(), ...payload })
      });
      await loadWalletSummary();
      const rebateMsg = res.rebateAwarded > 0 ? `\n（已同步向您的邀请人返利 ${res.rebateAwarded} 积分）` : '';
      alert(`业务已入账！\n${res.description}\n本次扣分：${res.deducted} 分，当前余额：${res.balanceAfter} 分。${rebateMsg}`);
    } catch (err) {
      alert(`扣分结算提示：${err.message}`);
    }
  }

  async function bindFriendInviteCode() {
    const code = $('bindFriendCodeInput').value.trim().toUpperCase();
    if (!code) {
      alert('请输入好友分享的邀请码。');
      return;
    }
    try {
      const res = await apiFetch('/api/v1/wallet/referral-bind', {
        method: 'POST',
        body: JSON.stringify({ studentId: getActiveStudentId(), inviteCode: code })
      });
      await loadWalletSummary();
      alert(`绑定成功！\n已为您增加迎新奖励 +${res.welcomeBonus} 积分（当前余额 ${res.balanceAfter} 分），同时已为好友【${res.inviterName}】发放 +${res.inviterBonus} 邀请积分！`);
    } catch (err) {
      alert(`绑定失败：${err.message}`);
    }
  }

  async function submitWithdrawRequest() {
    if (!$('withdrawRulesCheck').checked) {
      alert('请先勾选《积分与奖励规则》（含未成年人在家长监护下参与提示）。');
      return;
    }
    const pts = Number($('withdrawPointsInput').value) || 0;
    const account = $('withdrawAccountInput').value.trim();
    try {
      const res = await apiFetch('/api/v1/wallet/withdraw-request', {
        method: 'POST',
        body: JSON.stringify({
          studentId: getActiveStudentId(),
          pointsAmount: pts,
          accountNote: account,
          rulesAccepted: true
        })
      });
      $('withdrawAccountInput').value = '';
      await loadWalletSummary();
      alert(`提现申请已提交审核（单号 ${res.withdrawId}）！\n申请 ${res.pointsAmount} 积分折合 ¥${res.cashYuan}，当前剩余积分 ${res.balanceAfter}。`);
    } catch (err) {
      alert(`申请提现失败：${err.message}`);
    }
  }

  function drawReferralPoster() {
    const canvas = $('referralPosterCanvas');
    if (!canvas) return;
    const W = 720;
    const H = 960;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#1B365D');
    grad.addColorStop(0.65, '#173F47');
    grad.addColorStop(1, '#1F4E46');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = '#B58938';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, W - 48, H - 48);

    ctx.fillStyle = '#F6E5B8';
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px "PingFang SC", sans-serif';
    ctx.fillText('考点消灯｜自主提分规划与学习效果检测系统', W / 2, 92);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 38px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('16 科考点过关红黄绿灯', W / 2, 165);
    ctx.fillText('一站式定制提分方案', W / 2, 222);

    ctx.fillStyle = 'rgba(255,255,255,0.86)';
    ctx.font = '20px "PingFang SC", sans-serif';
    ctx.fillText('拍卷结构测漏 · 专属消灯任务包 · AI 智能组卷 · 精装成长报告', W / 2, 278);

    // 居中白色卡片
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(68, 330, W - 136, 470);

    const code = walletSummary?.inviteCode || 'MXU2026';
    const stuName = state.profile?.studentName || '冲刺学员';

    ctx.fillStyle = '#1B365D';
    ctx.font = 'bold 24px "PingFang SC", sans-serif';
    ctx.fillText(`来自【${stuName}】的专属学习邀请函`, W / 2, 392);

    ctx.fillStyle = '#5C6773';
    ctx.font = '18px "PingFang SC", sans-serif';
    ctx.fillText('访问 https://mrxu.uk 绑定下方邀请码', W / 2, 434);
    ctx.fillText('新人立享 +10 积分，消费再返 10% 积分奖励', W / 2, 466);

    // 专属邀请码金色框
    ctx.fillStyle = '#FBF6EA';
    ctx.fillRect(140, 500, W - 280, 96);
    ctx.strokeStyle = '#B58938';
    ctx.lineWidth = 2;
    ctx.strokeRect(140, 500, W - 280, 96);

    ctx.fillStyle = '#8A621B';
    ctx.font = '16px "PingFang SC", sans-serif';
    ctx.fillText('专属邀请码（点击复制或绑定）', W / 2, 532);
    ctx.fillStyle = '#1B365D';
    ctx.font = 'bold 38px monospace';
    ctx.fillText(code, W / 2, 578);

    // 机构印章与二维码矩阵标识
    ctx.strokeStyle = '#1B365D';
    ctx.lineWidth = 2;
    ctx.strokeRect(W / 2 - 58, 622, 116, 116);
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        if (((r * 7 + c + code.charCodeAt(r % code.length)) % 2) === 0 || (r < 2 && c < 2) || (r < 2 && c > 4) || (r > 4 && c < 2)) {
          ctx.fillStyle = '#1B365D';
          ctx.fillRect(W / 2 - 48 + c * 14, 632 + r * 14, 11, 11);
        }
      }
    }
    ctx.fillStyle = '#1F4E46';
    ctx.font = 'bold 16px "PingFang SC", sans-serif';
    ctx.fillText('mrxu.uk · 扫码 / 访问绑定即刻启程', W / 2, 772);

    ctx.fillStyle = '#F6E5B8';
    ctx.font = '17px "PingFang SC", sans-serif';
    ctx.fillText('考点消灯｜自主提分规划与学习效果检测系统 (mrxu.uk)', W / 2, 868);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = '14px "PingFang SC", sans-serif';
    ctx.fillText('温馨提示：未成年学员请在家长监护下参与积分活动 · 原创体系 盗版必究', W / 2, 906);
  }

  // ==================== 模块 5：管理员全能总控台 & 智能切题三级去重入库 ====================
  function initAdminConsoleView() {
    if (!$('ingestStageSelect').dataset.inited) {
      $('ingestStageSelect').value = state.manualStage === 'junior' ? 'junior' : 'senior';
      $('ingestStageSelect').dataset.inited = '1';
      renderIngestSubjectAndNodeSelects();
    }
    loadAdminOverview();
  }

  function renderIngestSubjectAndNodeSelects() {
    if (!bootstrap?.subjectOrder) return;
    const stage = $('ingestStageSelect').value === 'junior' ? 'junior' : 'senior';
    const order = bootstrap.subjectOrder[stage] || [];
    const curSubj = $('ingestSubjectSelect').value;
    $('ingestSubjectSelect').innerHTML = order
      .map(s => `<option value="${escapeHtml(s.key)}">${escapeHtml(s.label)}</option>`)
      .join('');
    if (order.some(s => s.key === curSubj)) $('ingestSubjectSelect').value = curSubj;

    const subjKey = $('ingestSubjectSelect').value || 'math';
    const chapters = bootstrap.catalog?.[stage]?.[subjKey]?.chapters || [];
    $('ingestKbNodeSelect').innerHTML = chapters.map(ch => `
      <optgroup label="${escapeHtml(ch.title)}">
        ${(ch.items || []).map(n => `<option value="${escapeHtml(n.nodeId)}">${escapeHtml(n.title)}</option>`).join('')}
      </optgroup>
    `).join('');
  }

  function formatMonitorSubjectTag(stage, subjectKey) {
    const stagePrefix = stage === 'junior' ? '初' : '高';
    const shortMap = {
      cn: '语',
      math: '数',
      en: '英',
      phys: '物',
      chem: '化',
      politics: stage === 'junior' ? '道' : '政',
      bio: '生',
      hist: '史',
      geo: '地'
    };
    return `${stagePrefix}${shortMap[subjectKey] || subjectKey}`;
  }

  function renderD1MonitorCard(data) {
    if (!$('adminD1MonitorCard') || !data) return;
    const usedBytes = Number(data.d1UsedBytes || 0);
    const limitBytes = Number(data.d1LimitBytes || (5120 * 1024 * 1024));
    const breakerBytes = Number(data.d1CircuitBreakerBytes || (4096 * 1024 * 1024));
    const usedMB = Number(data.d1UsedMB ?? (usedBytes / (1024 * 1024))).toFixed(2);
    const limitMB = Math.round(limitBytes / (1024 * 1024));
    const usedPctNum = Number(data.d1UsedPct ?? ((usedBytes / limitBytes) * 100));
    const usedPct = usedPctNum.toFixed(2);
    const tripped = Boolean(data.d1CircuitTripped || usedBytes >= breakerBytes);

    if ($('d1CapacityText')) {
      const srcNote = data.d1SizeSource === 'estimated' ? '（本地估算）' : '';
      $('d1CapacityText').textContent = `已用 ${usedMB} MB / ${limitMB} MB（5 GB · ${usedPct}%）${srcNote}`;
    }

    const fill = $('d1CapacityFill');
    if (fill) {
      const barWidth = usedBytes > 0 ? Math.max(1, Math.min(100, usedPctNum)) : 0;
      fill.style.width = `${barWidth}%`;
      fill.classList.remove('warn', 'danger');
      if (tripped || usedPctNum >= 80) fill.classList.add('danger');
      else if (usedPctNum >= 60) fill.classList.add('warn');
      const track = fill.parentElement;
      if (track) track.setAttribute('aria-valuenow', String(Math.round(Number(usedMB))));
    }

    const badge = $('d1MonitorStatusBadge');
    if (badge) {
      badge.className = 'badge';
      if (tripped) {
        badge.classList.add('badge-red');
        badge.textContent = '已触发 4 GB (4096 MB) 熔断保护 · 自动暂停入库';
      } else if (usedPctNum >= 60) {
        badge.classList.add('badge-yellow');
        badge.textContent = '容量偏高 · 接近 80% 警戒线';
      } else {
        badge.classList.add('badge-green');
        badge.textContent = '安全运行 · 未触及熔断';
      }
    }

    renderAdminAiCard(data.aiStatus || null);
    if ($('d1MonitorQbTotal')) $('d1MonitorQbTotal').textContent = `${data.questionBankCount || 0} 题`;
    if ($('d1MonitorQbSub')) $('d1MonitorQbSub').textContent = `待老师复核 ${data.unreviewedQuestionCount || 0} · 变式题 ${data.variantQuestionCount || 0}`;
    if ($('d1MonitorKbTotal')) $('d1MonitorKbTotal').textContent = `${data.knowledgeDocCount || 0} 份`;
    if ($('d1MonitorManualTotal')) $('d1MonitorManualTotal').textContent = `${data.manualNodeCount || 0} 个`;

    const pillsWrap = $('d1MonitorSubjectPills');
    if (pillsWrap) {
      const qBreakdown = Array.isArray(data.subjectBreakdown) ? data.subjectBreakdown : [];
      const kbBreakdown = Array.isArray(data.kbSubjectBreakdown) ? data.kbSubjectBreakdown : [];
      const qPills = qBreakdown.map(r => {
        const isActive = d1DrillState.open && d1DrillState.kind === 'qb' && d1DrillState.stage === r.stage && d1DrillState.subjectKey === r.subject_key;
        return `<button type="button" class="d1-subj-pill${isActive ? ' active' : ''}" data-drill-kind="qb" data-stage="${escapeHtml(r.stage)}" data-subj="${escapeHtml(r.subject_key)}" title="点击展开查看该科全部题目明细">${escapeHtml(formatMonitorSubjectTag(r.stage, r.subject_key))} ${Number(r.cnt || 0)}题</button>`;
      });
      const kbPills = kbBreakdown.map(r => {
        const isActive = d1DrillState.open && d1DrillState.kind === 'kb' && d1DrillState.stage === r.stage && d1DrillState.subjectKey === r.subject_key;
        return `<button type="button" class="d1-subj-pill is-kb${isActive ? ' active' : ''}" data-drill-kind="kb" data-stage="${escapeHtml(r.stage)}" data-subj="${escapeHtml(r.subject_key)}" title="点击展开查看该科全部讲义明细">${escapeHtml(formatMonitorSubjectTag(r.stage, r.subject_key))}讲义 ${Number(r.cnt || 0)}</button>`;
      });
      pillsWrap.innerHTML = (qPills.length || kbPills.length)
        ? `${qPills.join('')}${kbPills.join('')}`
        : '<span style="font-size:12px; color:var(--muted);">暂无分学科入库统计</span>';
    }
  }

  function renderAdminAiCard(ai) {
    if (!$('adminAiRoutingCard')) return;
    if (!ai) {
      if ($('aiPolicyMetaLine')) $('aiPolicyMetaLine').textContent = '暂无 AI 预算状态（请确认 D1 数据库已连接）。';
      return;
    }
    const oa = ai.openAi || {};
    const cf = ai.cloudflare || {};
    const us = ai.usage || {};

    const badge = $('aiPolicyStatusBadge');
    if (badge) {
      badge.className = 'badge';
      if (ai.routingMode === 'disabled') {
        badge.classList.add('badge-red');
        badge.textContent = '已停用生成 AI';
      } else if (ai.routingMode === 'cloudflare_only' || ai.activeProvider === 'cloudflare') {
        badge.classList.add('badge-yellow');
        badge.textContent = ai.routingMode === 'cloudflare_only' ? '回滚模式：仅 Cloudflare' : `当前兜底：Cloudflare (${oa.status || 'paused'})`;
      } else if (ai.activeProvider === 'openai') {
        badge.classList.add('badge-green');
        badge.textContent = 'OpenAI 优先运行中';
      } else {
        badge.classList.add('badge-red');
        badge.textContent = '主备均不可用';
      }
    }

    const srcBadge = $('aiBalanceSourceTag');
    if (srcBadge) {
      srcBadge.className = 'badge ' + (ai.balanceSource === 'openai_costs_api_reconciled' ? 'badge-green' : 'badge-yellow');
      srcBadge.textContent = ai.balanceSource === 'openai_costs_api_reconciled'
        ? 'Costs API 已对账'
        : (ai.balanceSource === 'unverified' ? '未核对（不开启 OpenAI）' : '本站台账估算 / 人工核对');
    }

    if ($('aiPolicyMetaLine')) {
      const astraTxt = oa.astra?.enabled ? `Astra 已显式授权 (${(oa.astra.allowedTasks || []).join(',') || '无任务'})` : 'Astra 自动升级：默认关闭';
      const cfgErr = oa.lastConfigError ? ` · 配置告警：${oa.lastConfigError}` : '';
      $('aiPolicyMetaLine').textContent = `策略：${ai.routingMode} | 预算版本：${ai.budgetVersion} | 密钥状态：${ai.openAiKeyConfigured ? 'OpenAI Key 已配置' : '缺 OpenAI Key'} / ${ai.cloudflareAiBound ? 'CF AI 已绑定' : '未绑定 CF AI'} | ${astraTxt}${cfgErr}`;
    }

    if ($('aiOpenAiBudgetValue')) {
      $('aiOpenAiBudgetValue').textContent = `$${Number(oa.siteAllocatedBudgetUsd || 0).toFixed(2)} / 已用 $${Number(oa.siteSpentUsd || 0).toFixed(4)}`;
    }
    if ($('aiOpenAiBudgetSub')) {
      const remTxt = `$${Number(oa.estimatedEffectiveRemainingUsd || 0).toFixed(4)}`;
      const holdTxt = `$${Number(oa.siteUnconfirmedUsd || 0).toFixed(4)}`;
      $('aiOpenAiBudgetSub').textContent = `有效可用估算：${remTxt}（含 $${Number(oa.reserveBufferUsd || 0).toFixed(2)} 安全余量）· 超时挂账：${holdTxt}`;
    }
    if ($('aiOpenAiExpiryValue')) {
      $('aiOpenAiExpiryValue').textContent = oa.grantExpiresAtShanghai || '未设置到期时间';
    }
    if ($('aiOpenAiVerifySub')) {
      $('aiOpenAiVerifySub').textContent = `最近核对：${oa.verifiedAtShanghai || '尚未核对'} · 他项目消耗：$${Number(oa.otherProjectsSpendUsd || 0).toFixed(2)}`;
    }
    if ($('aiCloudflareQuotaValue')) {
      $('aiCloudflareQuotaValue').textContent = `${cf.freeDailyNeuronsUsed || 0} / ${cf.freeDailyNeuronsLimit || 10000} Neurons (UTC)`;
    }
    if ($('aiCloudflareQuotaSub')) {
      $('aiCloudflareQuotaSub').textContent = `套餐：${cf.planType || 'free'} · Paid 超额：$${Number(cf.paidSpentUsd || 0).toFixed(4)}/$${Number(cf.paidMonthlyBudgetUsd || 0).toFixed(2)} · Gateway 预付：$${Number(cf.gatewayPrepaidSpentUsd || 0).toFixed(4)}/$${Number(cf.gatewayPrepaidBudgetUsd || 0).toFixed(2)}`;
    }
    if ($('aiUsageStatsValue')) {
      $('aiUsageStatsValue').textContent = `${us.totalRequests || 0} 次请求 · 错 ${us.errorCount || 0} · 缓存命中 ${us.cacheHitCount || 0}`;
    }
    if ($('aiUsageSwitchSub')) {
      const tokTxt = `In ${us.totalInputTokens || 0} / Out ${us.totalOutputTokens || 0}`;
      $('aiUsageSwitchSub').textContent = `${tokTxt} · 最近切换：${oa.lastSwitchReason || '无'}${oa.lastSwitchAtShanghai ? ' @ ' + oa.lastSwitchAtShanghai : ''}`;
    }

    if ($('aiRoutingModeSelect')) $('aiRoutingModeSelect').value = ai.routingMode || 'openai_first';
    if ($('aiBudgetVersionInput') && !$('aiBudgetVersionInput').matches(':focus')) {
      $('aiBudgetVersionInput').value = ai.budgetVersion || '';
    }
    if ($('aiSiteBudgetInput') && !$('aiSiteBudgetInput').matches(':focus')) {
      $('aiSiteBudgetInput').value = String(oa.siteAllocatedBudgetUsd ?? 0);
    }
    if ($('aiGrantRemainingInput') && !$('aiGrantRemainingInput').matches(':focus') && oa.grantVerifiedRemainingUsd !== null && oa.grantVerifiedRemainingUsd !== undefined) {
      $('aiGrantRemainingInput').value = String(oa.grantVerifiedRemainingUsd);
    }
    if ($('aiOtherSpendInput') && !$('aiOtherSpendInput').matches(':focus')) {
      $('aiOtherSpendInput').value = String(oa.otherProjectsSpendUsd ?? 0);
    }
    if ($('aiGrantExpiresInput') && !$('aiGrantExpiresInput').matches(':focus')) {
      $('aiGrantExpiresInput').value = oa.grantExpiresAtUtc || '';
    }

    const box = $('aiModelBreakdownBox');
    if (box) {
      const rows = Array.isArray(ai.byProviderModel) ? ai.byProviderModel : [];
      box.innerHTML = rows.length
        ? '<strong>模型用量明细：</strong>' + rows.map(r => `<span class="badge badge-navy" style="margin-right:6px;">${escapeHtml(r.provider)}/${escapeHtml(r.model_id)}: ${r.requests}次 · $${Number(r.estimated_cost_usd || 0).toFixed(4)} · ${r.neurons_used || 0}N</span>`).join('')
        : '暂无 AI 模型调用记录。';
    }
  }

  async function refreshAiStatusOnly() {
    if (!canSwitchAdmin) return;
    try {
      const st = await apiFetch('/api/v1/admin/ai/status');
      renderAdminAiCard(st);
    } catch (err) {
      alert(`获取 AI 监控状态失败：${err.message}`);
    }
  }

  async function saveAdminAiConfig() {
    if (!canSwitchAdmin) {
      alert('仅管理员可修改 AI 路由或预算配置。');
      return;
    }
    try {
      const payload = {
        routingMode: $('aiRoutingModeSelect')?.value || 'openai_first',
        budgetVersion: ($('aiBudgetVersionInput')?.value || '').trim() || undefined,
        siteAllocatedBudgetUsd: Number($('aiSiteBudgetInput')?.value || 0),
        otherProjectsSpendUsd: Number($('aiOtherSpendInput')?.value || 0),
        grantExpiresAt: ($('aiGrantExpiresInput')?.value || '').trim() || null
      };
      const grRaw = ($('aiGrantRemainingInput')?.value || '').trim();
      if (grRaw !== '') payload.grantVerifiedRemainingUsd = Number(grRaw);
      const res = await apiFetch('/api/v1/admin/ai/config', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      renderAdminAiCard(res.aiStatus);
      alert('AI 策略与预算核对配置已保存生效。');
    } catch (err) {
      alert(`保存 AI 配置失败：${err.message}`);
    }
  }

  async function downloadOrPrintAiReport(format) {
    if (!canSwitchAdmin) {
      alert('仅管理员可导出 AI 用量报表。');
      return;
    }
    try {
      const res = await fetch(`/api/v1/admin/ai/report?format=${encodeURIComponent(format)}`, {
        headers: accessCode ? { 'X-Paper-Access-Code': accessCode } : {}
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      if (format === 'html') {
        const htmlText = await res.text();
        const blob = new Blob([htmlText], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank', 'noopener');
        setTimeout(() => URL.revokeObjectURL(url), 60000);
        return;
      }
      const text = await res.text();
      const mime = format === 'csv' ? 'text/csv;charset=utf-8' : 'application/json;charset=utf-8';
      const ext = format === 'csv' ? 'csv' : 'json';
      const blob = new Blob([text], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mrxu-ai-report-${new Date().toISOString().slice(0, 10)}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert(`导出 AI 报表失败：${err.message}`);
    }
  }

  function closeD1Drilldown() {
    d1DrillState.open = false;
    d1DrillState.lastKbItems = [];
    const panel = $('d1SubjectDrilldownPanel');
    if (panel) {
      panel.classList.add('hidden');
      panel.classList.remove('is-kb');
      panel.innerHTML = '';
    }
    const pillsWrap = $('d1MonitorSubjectPills');
    if (pillsWrap) {
      pillsWrap.querySelectorAll('.d1-subj-pill.active').forEach(el => el.classList.remove('active'));
    }
  }

  function syncActiveDrillPillHighlight() {
    const pillsWrap = $('d1MonitorSubjectPills');
    if (!pillsWrap) return;
    pillsWrap.querySelectorAll('.d1-subj-pill').forEach(btn => {
      const matched = d1DrillState.open
        && btn.dataset.drillKind === d1DrillState.kind
        && btn.dataset.stage === d1DrillState.stage
        && btn.dataset.subj === d1DrillState.subjectKey;
      btn.classList.toggle('active', matched);
    });
  }

  function getSubjectNodeGroupsHtml(stage, subjectKey, selectedNodeId) {
    const subjCat = bootstrap?.catalog?.[stage]?.[subjectKey];
    const chapters = subjCat?.chapters || [];
    if (!chapters.length) {
      return `<option value="${escapeHtml(selectedNodeId || '')}">${escapeHtml(selectedNodeId || '暂无可选《过关手册》节点')}</option>`;
    }
    let hasExact = false;
    const html = chapters.map(ch => `
      <optgroup label="${escapeHtml(ch.title)}">
        ${(ch.items || []).map(n => {
          const isSel = n.nodeId === selectedNodeId;
          if (isSel) hasExact = true;
          return `<option value="${escapeHtml(n.nodeId)}" ${isSel ? 'selected' : ''}>${escapeHtml(n.title)}</option>`;
        }).join('')}
      </optgroup>
    `).join('');
    if (selectedNodeId && !hasExact) {
      return `<option value="${escapeHtml(selectedNodeId)}" selected>${escapeHtml(selectedNodeId)}（当前值）</option>${html}`;
    }
    return html;
  }

  function formatSubjectDisplayLabel(stage, subjectKey) {
    const stageText = stage === 'junior' ? '初中' : '高中';
    const subjLabel = bootstrap?.catalog?.[stage]?.[subjectKey]?.label
      || formatMonitorSubjectTag(stage, subjectKey);
    return `${stageText} · ${subjLabel}`;
  }

  function openKbFulltextModal(doc) {
    if (!doc) return;
    $('legalModalBadge').textContent = `${doc.kb_category || '知识库讲义'} · ${formatSubjectDisplayLabel(doc.stage, doc.subject_key)}`;
    $('legalModalTitle').textContent = doc.title || '未命名讲义';
    const nodeNote = doc.chapterTitle || doc.manualNodeTitle
      ? ` ｜ 手册章节：${doc.chapterTitle ? doc.chapterTitle + ' · ' : ''}${doc.manualNodeTitle || ''}`
      : '';
    $('legalModalMeta').textContent = `来源文件：${doc.source_file_name || '系统录入'} ｜ 字数：${Number(doc.char_count || (doc.content_markdown || '').length)} 字${nodeNote}`;
    $('legalModalBody').innerHTML = `<div class="d1-kb-fulltext">${escapeHtml(doc.content_markdown || '（暂无正文内容）')}</div>`;
    renderMathInContainer($('legalModalBody'));
    $('legalModalBody').scrollTop = 0;
    $('legalModalBackdrop').classList.remove('hidden');
  }

  async function fetchAndRenderD1Drilldown() {
    const panel = $('d1SubjectDrilldownPanel');
    if (!panel) return;
    if (!canSwitchAdmin || state.role !== 'admin') {
      closeD1Drilldown();
      return;
    }

    syncActiveDrillPillHighlight();
    panel.classList.remove('hidden');
    panel.classList.toggle('is-kb', d1DrillState.kind === 'kb');
    const titleLabel = formatSubjectDisplayLabel(d1DrillState.stage, d1DrillState.subjectKey);
    panel.innerHTML = `<div style="padding:18px; text-align:center; color:var(--muted); font-size:13px;">⏳ 正在从云端 D1 加载【${escapeHtml(titleLabel)}】${d1DrillState.kind === 'kb' ? '讲义' : '题目'}明细...</div>`;

    try {
      if (d1DrillState.kind === 'qb') {
        const qs = new URLSearchParams({
          stage: d1DrillState.stage,
          subjectKey: d1DrillState.subjectKey,
          page: String(d1DrillState.page || 1),
          pageSize: String(d1DrillState.pageSize || 20)
        });
        if (d1DrillState.q) qs.set('q', d1DrillState.q);
        if (d1DrillState.chapterId) qs.set('chapterId', d1DrillState.chapterId);

        const res = await apiFetch(`/api/v1/admin/subject-questions?${qs.toString()}`);
        d1DrillState.page = res.page || 1;
        d1DrillState.total = res.total || 0;
        d1DrillState.totalPages = res.totalPages || 1;
        const items = res.items || [];
        const chapters = bootstrap?.catalog?.[d1DrillState.stage]?.[d1DrillState.subjectKey]?.chapters || [];
        const chapterOpts = chapters.map(ch =>
          `<option value="${escapeHtml(ch.chapterId)}" ${d1DrillState.chapterId === ch.chapterId ? 'selected' : ''}>${escapeHtml(ch.title)}（${(ch.items || []).length}个题型）</option>`
        ).join('');

        const cardsHtml = items.length
          ? items.map((q, idx) => {
              const seq = (d1DrillState.page - 1) * d1DrillState.pageSize + idx + 1;
              const safeSvg = sanitizeSafeSvg(q.diagram_svg);
              const optsHtml = Array.isArray(q.options) && q.options.length
                ? `<div class="d1-q-opts">${q.options.map(o => `<div>${escapeHtml(String(o))}</div>`).join('')}</div>`
                : '';
              const reviewBadge = q.review_status === 'unreviewed'
                ? '<span class="badge badge-yellow">待老师复核</span>'
                : (q.review_status === 'approved' ? '<span class="badge badge-green">已人工复核</span>' : `<span class="badge badge-navy">${escapeHtml(q.review_status || '')}</span>`);
              const nodeTagText = `${q.chapterTitle ? `${q.chapterTitle} · ` : ''}${q.manualNodeTitle || '未分类节点'}`;
              const humanBadge = formatManualQuestionLabel({
                seq,
                stage: q.stage || d1DrillState.stage,
                subjectKey: q.subject_key || d1DrillState.subjectKey,
                chapterTitle: q.chapterTitle || '',
                manualNodeTitle: q.manualNodeTitle || '未分类节点'
              });

              return `
                <article class="d1-q-card" data-q-card="${escapeHtml(q.q_id)}">
                  <div class="d1-q-meta">
                    <span class="badge badge-navy" data-q-tag-badge="${escapeHtml(q.q_id)}" data-q-seq="${seq}">${escapeHtml(humanBadge)}</span>
                    ${wrongQuestionButton(q, d1DrillState)}
                    <span class="badge badge-gold">📄 来源：${escapeHtml(q.source_file_name || '系统内置基准真题库')}</span>
                    <span class="badge ${q.difficulty === '压轴' ? 'badge-red' : (q.difficulty === '中等' ? 'badge-yellow' : 'badge-green')}">${escapeHtml(q.difficulty || '中等')} · ${escapeHtml(q.question_type || '综合')}</span>
                    ${Number(q.is_variant) === 1 ? '<span class="badge badge-gold">变式训练题</span>' : ''}
                    ${reviewBadge}
                  </div>
                  ${isEnglishQuestion(q, d1DrillState.subjectKey)
                    ? renderEnglishStemHtml(q, `admin_${seq}`, { safeSvg, imgHtml: renderQuestionImageHtml(q.image_url), fallbackOptsHtml: optsHtml })
                    : `
                      <div class="d1-q-stem">${escapeHtml(q.stem_text || '')}</div>
                      ${optsHtml}
                      ${safeSvg ? `<div class="exam-q-svg">${safeSvg}</div>` : ''}
                      ${renderQuestionImageHtml(q.image_url)}
                    `}
                  ${isEnglishQuestion(q, d1DrillState.subjectKey)
                    ? renderEnglishStudyPanelHtml(q, `admin_${seq}`, { subjectKey: q.subject_key || d1DrillState.subjectKey })
                    : (isHistoryQuestion(q, d1DrillState.subjectKey)
                      ? renderHistoryStudyPanelHtml(q, `admin_${seq}`, { subjectKey: q.subject_key || d1DrillState.subjectKey })
                      : (isPoliticsQuestion(q, d1DrillState.subjectKey)
                        ? renderPoliticsStudyPanelHtml(q, `admin_${seq}`, { subjectKey: q.subject_key || d1DrillState.subjectKey })
                        : (hasMathStudy(q, d1DrillState.subjectKey, d1DrillState.stage)
                          ? renderMathStudyPanelHtml(q, `admin_${seq}`, { subjectKey: q.subject_key || d1DrillState.subjectKey })
                          : `
                            <div class="d1-q-ans-box">
                              ${geographyNoteButton(q, d1DrillState)}
                              <div><strong>【参考答案】</strong>${renderQuestionAnswer(q.answer_text || '略')}</div>
                              <div style="margin-top:4px;"><strong>【解析】</strong>${renderQuestionExplanation(q.analysis_text || q.explanation || '略')}</div>
                            </div>
                          `)))}
                  <div class="d1-q-actions">
                    <span style="font-size:12px; font-weight:700; color:var(--primary);">快捷改标签：</span>
                    <select class="select" data-q-node-select="${escapeHtml(q.q_id)}">
                      ${getSubjectNodeGroupsHtml(d1DrillState.stage, d1DrillState.subjectKey, q.manual_node_id)}
                    </select>
                    <button type="button" class="btn btn-primary btn-sm" data-q-save-node="${escapeHtml(q.q_id)}">💾 保存标签</button>
                    <button type="button" class="btn btn-outline btn-sm" style="color:var(--red); border-color:#E7B8B8;" data-q-delete="${escapeHtml(q.q_id)}">🗑️ 删除该题</button>
                  </div>
                </article>
              `;
            }).join('')
          : '<div style="padding:20px; text-align:center; color:var(--muted);">当前筛选条件下暂无匹配题目。</div>';

        panel.innerHTML = `
          <div class="d1-drill-head">
            <div>
              <strong style="font-size:15px; color:var(--primary);">📚 ${escapeHtml(titleLabel)} · 入库题目明细</strong>
              <span class="badge badge-navy" style="margin-left:6px;">共 ${res.total || 0} 题</span>
              <span style="font-size:12px; color:var(--muted); margin-left:6px;">第 ${res.page || 1} / ${res.totalPages || 1} 页</span>
            </div>
            <button type="button" class="btn btn-outline btn-sm" data-drill-close="1">收起列表 ▲</button>
          </div>
          <div class="d1-drill-toolbar">
            <input id="d1DrillSearchInput" class="input" type="text" value="${escapeHtml(d1DrillState.q)}" placeholder="搜索题干、选项、答案解析或来源试卷文件名...">
            <select id="d1DrillChapterSelect" class="select">
              <option value="">全部《过关手册》章节</option>
              ${chapterOpts}
            </select>
            <button type="button" id="d1DrillSearchBtn" class="btn btn-primary btn-sm">🔍 筛选</button>
            <button type="button" id="d1DrillResetBtn" class="btn btn-outline btn-sm">重置</button>
          </div>
          <div class="d1-drill-list">${cardsHtml}</div>
          <div class="d1-pagination">
            <span>共 <strong>${res.total || 0}</strong> 题 · 每页 ${d1DrillState.pageSize} 题 · 当前第 ${res.page || 1}/${res.totalPages || 1} 页</span>
            <div class="btn-row">
              <button type="button" class="btn btn-outline btn-sm" data-drill-page="${Math.max(1, (res.page || 1) - 1)}" ${(res.page || 1) <= 1 ? 'disabled' : ''}>◀ 上一页</button>
              <button type="button" class="btn btn-outline btn-sm" data-drill-page="${Math.min(res.totalPages || 1, (res.page || 1) + 1)}" ${(res.page || 1) >= (res.totalPages || 1) ? 'disabled' : ''}>下一页 ▶</button>
            </div>
          </div>
        `;
      } else {
        const qs = new URLSearchParams({
          stage: d1DrillState.stage,
          subjectKey: d1DrillState.subjectKey
        });
        if (d1DrillState.q) qs.set('q', d1DrillState.q);
        const res = await apiFetch(`/api/v1/admin/subject-kb-docs?${qs.toString()}`);
        const items = res.items || [];
        d1DrillState.lastKbItems = items;

        const cardsHtml = items.length
          ? items.map((d, idx) => {
              const contentStr = String(d.content_markdown || '');
              const preview = contentStr.length > 160 ? `${contentStr.slice(0, 160)}...` : contentStr;
              const nodeLabel = d.chapterTitle || d.manualNodeTitle
                ? `${d.chapterTitle ? `${d.chapterTitle} · ` : ''}${d.manualNodeTitle || ''}`
                : '学科通用讲义';
              return `
                <article class="d1-kb-card" data-kb-card="${escapeHtml(d.doc_id)}">
                  <div class="d1-q-meta">
                    <span class="badge badge-navy">#${idx + 1} · ${escapeHtml(titleLabel)} · 《考点过关手册》${escapeHtml(nodeLabel)}</span>
                    <span class="badge ${d.kb_category === '总结归纳类' ? 'badge-gold' : 'badge-green'}">${escapeHtml(d.kb_category || '基础必掌握类')}</span>
                    <span class="badge badge-gold">📄 ${escapeHtml(d.source_file_name || '系统录入')}</span>
                    <span style="color:var(--muted);">字数：<strong>${Number(d.char_count || contentStr.length)}</strong> 字 · ${escapeHtml(d.created_at || '')}</span>
                  </div>
                  <div style="font-size:14.5px; font-weight:700; color:var(--primary);">${escapeHtml(d.title || '未命名讲义')}</div>
                  <div class="d1-kb-preview">${escapeHtml(preview)}</div>
                  <div class="d1-q-actions">
                    <button type="button" class="btn btn-primary btn-sm" data-kb-view="${escapeHtml(d.doc_id)}">📖 查看全文</button>
                    <button type="button" class="btn btn-outline btn-sm" style="color:var(--red); border-color:#E7B8B8;" data-kb-delete="${escapeHtml(d.doc_id)}">🗑️ 删除讲义</button>
                  </div>
                </article>
              `;
            }).join('')
          : '<div style="padding:20px; text-align:center; color:var(--muted);">当前筛选条件下暂无匹配知识库讲义。</div>';

        panel.innerHTML = `
          <div class="d1-drill-head">
            <div>
              <strong style="font-size:15px; color:var(--accent);">📖 ${escapeHtml(titleLabel)} · 知识库讲义明细</strong>
              <span class="badge badge-green" style="margin-left:6px;">共 ${res.total || 0} 份</span>
            </div>
            <button type="button" class="btn btn-outline btn-sm" data-drill-close="1">收起列表 ▲</button>
          </div>
          <div class="d1-drill-toolbar">
            <input id="d1DrillSearchInput" class="input" type="text" value="${escapeHtml(d1DrillState.q)}" placeholder="搜索讲义标题、来源文件名或正文关键词...">
            <button type="button" id="d1DrillSearchBtn" class="btn btn-accent btn-sm">🔍 筛选</button>
            <button type="button" id="d1DrillResetBtn" class="btn btn-outline btn-sm">重置</button>
          </div>
          <div class="d1-drill-list">${cardsHtml}</div>
        `;
      }
      renderMathInContainer(panel);
    } catch (err) {
      panel.innerHTML = `
        <div class="d1-drill-head">
          <strong style="color:var(--red);">加载明细失败：${escapeHtml(err.message)}</strong>
          <button type="button" class="btn btn-outline btn-sm" data-drill-close="1">收起列表 ▲</button>
        </div>
      `;
    }
  }

  async function loadAdminOverview() {
    if (!accessCode || !bootstrap?.d1Enabled) return;
    try {
      const data = await apiFetch('/api/v1/admin/overview');
      renderD1MonitorCard(data);
      const stus = data.students || [];
      $('adminStudentsTableBody').innerHTML = stus.length
        ? stus.map(s => `
            <tr>
              <td>
                <strong>${escapeHtml(s.display_alias)}</strong>
                <div style="font-size:11.5px; color:var(--muted);">${escapeHtml(s.grade_label)} · ${escapeHtml(s.province || '')}${escapeHtml(s.city || '')}</div>
              </td>
              <td><span class="badge badge-navy">${escapeHtml(MODE_LABELS[s.service_mode] || s.service_mode || '自学模式')}</span></td>
              <td><strong style="color:var(--accent);">${s.points_balance ?? 100}</strong> 分</td>
              <td>${Number(s.course_enabled) === 1 ? '<span class="badge badge-green">已开通报课</span>' : '<span class="badge badge-yellow">未开通</span>'}</td>
              <td style="display:flex; gap:6px; flex-wrap:wrap;">
                <button type="button" class="btn btn-primary btn-sm" data-adm-proxy="${escapeHtml(s.student_id)}">代管切换</button>
                <button type="button" class="btn btn-outline btn-sm" data-adm-pts="${escapeHtml(s.student_id)}" data-delta="100">+100分</button>
                <button type="button" class="btn btn-outline btn-sm" data-adm-pts="${escapeHtml(s.student_id)}" data-delta="-50">-50分</button>
                <button type="button" class="btn btn-accent btn-sm" data-adm-course="${escapeHtml(s.student_id)}" data-enable="${Number(s.course_enabled) === 1 ? '0' : '1'}">${Number(s.course_enabled) === 1 ? '关闭报课' : '开通报课'}</button>
              </td>
            </tr>
          `).join('')
        : '<tr><td colspan="5" style="color:var(--muted); text-align:center;">暂无云端学员记录</td></tr>';

      const wds = data.withdrawals || [];
      $('adminWithdrawalsTableBody').innerHTML = wds.length
        ? wds.map(w => `
            <tr>
              <td>${escapeHtml(w.display_alias || w.student_id)}</td>
              <td><strong>${w.points_amount}分</strong> / ¥${w.cash_yuan}</td>
              <td>${escapeHtml(w.admin_note || '--')}</td>
              <td>${w.audit_status === 'pending' ? '<span class="badge badge-yellow">待审核</span>' : (w.audit_status === 'approved' ? '<span class="badge badge-green">已通过</span>' : '<span class="badge badge-red">已驳回</span>')}</td>
              <td>
                ${w.audit_status === 'pending'
                  ? `<button type="button" class="btn btn-accent btn-sm" data-wd-audit="${escapeHtml(w.withdraw_id)}" data-dec="approved">✓ 批准</button>
                     <button type="button" class="btn btn-outline btn-sm" data-wd-audit="${escapeHtml(w.withdraw_id)}" data-dec="rejected">✕ 驳回退分</button>`
                  : '<span style="font-size:12px; color:var(--muted);">已完结</span>'}
              </td>
            </tr>
          `).join('')
        : '<tr><td colspan="5" style="color:var(--muted); text-align:center;">暂无提现审核申请</td></tr>';

      const kbs = data.knowledgeDocs || [];
      $('kbDocsTableBody').innerHTML = kbs.length
        ? kbs.map(d => `
            <tr>
              <td><span class="badge ${d.kb_category === '总结归纳类' ? 'badge-gold' : 'badge-navy'}">${escapeHtml(d.kb_category)}</span></td>
              <td><strong>${escapeHtml(d.title)}</strong><br><span style="font-size:11.5px; color:var(--muted);">${escapeHtml(d.stage)} · ${escapeHtml(d.subject_key)}</span></td>
              <td style="font-size:12px; color:var(--muted);">${escapeHtml(d.created_at || '')}</td>
            </tr>
          `).join('')
        : '<tr><td colspan="3" style="color:var(--muted); text-align:center;">暂无已上传的知识库讲义</td></tr>';

      $('qbStatsBadge').textContent = `云端题库：${data.questionBankCount || 0} 题（待老师复核 ${data.unreviewedQuestionCount || 0} · 含配图 ${data.svgQuestionCount || 0} · 变式 ${data.variantQuestionCount || 0}）｜知识库讲义：${data.knowledgeDocCount || 0} 份`;

      const qs = data.recentQuestions || [];
      $('recentQuestionsBody').innerHTML = qs.length
        ? qs.map((q, idx) => {
            const recentHumanLabel = formatManualQuestionLabel({
              seq: idx + 1,
              stage: q.stage,
              subjectKey: q.subject_key,
              chapterTitle: q.chapterTitle || '',
              manualNodeTitle: q.manualNodeTitle || '综合题型'
            });
            return `
            <tr>
              <td><span class="badge badge-navy">${escapeHtml(q.question_type)} · ${escapeHtml(q.difficulty)}</span></td>
              <td>
                <div style="font-size:11.5px; color:var(--primary); font-weight:600; margin-bottom:3px;">${escapeHtml(recentHumanLabel)}</div>
                <div>${escapeHtml(String(q.stem_text || '').slice(0, 75))}</div>
                ${sanitizeSafeSvg(q.diagram_svg) ? '<span class="badge badge-navy" style="margin-top:4px;">含SVG配图</span>' : ''}
                ${q.image_url ? '<span class="badge badge-navy" style="margin-top:4px; margin-left:4px;">含配图</span>' : ''}
              </td>
              <td>
                ${Number(q.is_variant) === 1 ? '<span class="badge badge-gold">变式训练题</span>' : '<span class="badge badge-green">标准原题</span>'}
                ${q.review_status === 'unreviewed' ? '<span class="badge badge-yellow" style="margin-left:4px;">待老师复核</span>' : ''}
              </td>
            </tr>
          `;
          }).join('')
        : '<tr><td colspan="3" style="color:var(--muted); text-align:center;">云端自定义题库暂无新增试题，请使用上方切题工具入库</td></tr>';
      renderMathInContainer($('recentQuestionsBody'));
    } catch (err) {
      console.error('admin overview err', err);
    }
  }

  async function exportFullDatabaseBackup() {
    if (!canSwitchAdmin) {
      alert('权限不足：仅管理员专属密码登录时可导出全库数据备份。');
      return;
    }
    const btn = $('exportFullDbBackupBtn');
    const prevText = btn ? btn.textContent : '';
    if (btn) {
      btn.disabled = true;
      btn.textContent = '⏳ 正在打包全库 JSON...';
    }
    try {
      const backup = await apiFetch('/api/v1/admin/export-backup');
      const jsonStr = JSON.stringify(backup, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const dateStr = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `mrxu-full-d1-backup-${dateStr}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      const cnts = backup.tableCounts || {};
      alert(`全库数据备份导出成功！\n学员档案：${cnts.student_profiles || 0} 条\n过关进度：${cnts.student_manual_progress || 0} 条\n知识库讲义：${cnts.knowledge_base_docs || 0} 份\n题库试题：${cnts.question_bank || 0} 题`);
    } catch (err) {
      alert(`全库备份导出失败：${err.message}`);
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = prevText || '📥 一键导出全库数据备份';
      }
    }
  }

  // 零外部依赖解析 .docx (ZIP -> word/document.xml) / .txt / PDF 文本流
  async function extractTextFromUploadedFile(file) {
    const name = (file?.name || '').toLowerCase();
    if (name.endsWith('.txt') || name.endsWith('.md') || name.endsWith('.csv')) {
      return await file.text();
    }
    if (name.endsWith('.docx')) {
      const buf = new Uint8Array(await file.arrayBuffer());
      const view = new DataView(buf.buffer);
      let offset = 0;
      const decoder = new TextDecoder('utf-8');
      while (offset + 30 < buf.length) {
        if (view.getUint32(offset, true) !== 0x04034b50) break;
        const method = view.getUint16(offset + 8, true);
        const compSize = view.getUint32(offset + 18, true);
        const nameLen = view.getUint16(offset + 26, true);
        const extraLen = view.getUint16(offset + 28, true);
        const fname = decoder.decode(buf.subarray(offset + 30, offset + 30 + nameLen));
        const dataStart = offset + 30 + nameLen + extraLen;
        const dataEnd = dataStart + compSize;
        if (fname === 'word/document.xml') {
          let xmlStr = '';
          const payload = buf.subarray(dataStart, dataEnd);
          if (method === 0) {
            xmlStr = decoder.decode(payload);
          } else if (method === 8 && typeof DecompressionStream !== 'undefined') {
            const ds = new DecompressionStream('deflate-raw');
            const stream = new Blob([payload]).stream().pipeThrough(ds);
            xmlStr = await new Response(stream).text();
          }
          if (xmlStr) {
            const doc = new DOMParser().parseFromString(xmlStr, 'application/xml');
            const localOf = el => el?.localName || String(el?.nodeName || '').split(':').pop();
            const omathSymMap = {
              '×': '\\times ', '÷': '\\div ', '±': '\\pm ', '∓': '\\mp ',
              '≤': '\\le ', '≥': '\\ge ', '≠': '\\neq ', '≈': '\\approx ',
              '∞': '\\infty ', '∠': '\\angle ', '△': '\\triangle ', '⊙': '\\odot ',
              '⊥': '\\perp ', '∥': '\\parallel ', '≌': '\\cong ', '∽': '\\backsim ',
              '°': '^\\circ', '∀': '\\forall ', '∃': '\\exists ', '∈': '\\in ',
              '∉': '\\notin ', '⊆': '\\subseteq ', '∪': '\\cup ', '∩': '\\cap ',
              '∅': '\\varnothing ', '→': '\\to ', '⇒': '\\Rightarrow ', '⇔': '\\Leftrightarrow ',
              'π': '\\pi ', 'α': '\\alpha ', 'β': '\\beta ', 'γ': '\\gamma ',
              'θ': '\\theta ', 'λ': '\\lambda ', 'μ': '\\mu ', 'Δ': '\\Delta ', 'Ω': '\\Omega '
            };
            const mapMathText = txt => String(txt || '').replace(/[×÷±∓≤≥≠≈∞∠△⊙⊥∥≌∽°∀∃∈∉⊆∪∩∅→⇒⇔παβγθλμΔΩ]/g, ch => omathSymMap[ch] || ch);
            const omathToStr = node => {
              const tag = localOf(node);
              if (tag === 't') return mapMathText(node.textContent || '');
              if (tag.endsWith('Pr') || tag === 'ctrlPr') return '';
              const kids = Array.from(node.children || []);
              if (tag === 'f') {
                const num = kids.find(c => localOf(c) === 'num');
                const den = kids.find(c => localOf(c) === 'den');
                return `\\frac{${num ? omathToStr(num) : ''}}{${den ? omathToStr(den) : ''}}`;
              }
              if (tag === 'sSup') {
                const e = kids.find(c => localOf(c) === 'e');
                const sup = kids.find(c => localOf(c) === 'sup');
                return `{${e ? omathToStr(e) : ''}}^{${sup ? omathToStr(sup) : ''}}`;
              }
              if (tag === 'sSub') {
                const e = kids.find(c => localOf(c) === 'e');
                const sub = kids.find(c => localOf(c) === 'sub');
                return `{${e ? omathToStr(e) : ''}}_{${sub ? omathToStr(sub) : ''}}`;
              }
              if (tag === 'sSubSup') {
                const e = kids.find(c => localOf(c) === 'e');
                const sub = kids.find(c => localOf(c) === 'sub');
                const sup = kids.find(c => localOf(c) === 'sup');
                return `{${e ? omathToStr(e) : ''}}_{${sub ? omathToStr(sub) : ''}}^{${sup ? omathToStr(sup) : ''}}`;
              }
              if (tag === 'rad') {
                const deg = kids.find(c => localOf(c) === 'deg');
                const e = kids.find(c => localOf(c) === 'e');
                const degStr = deg ? omathToStr(deg).trim() : '';
                return degStr ? `\\sqrt[${degStr}]{${e ? omathToStr(e) : ''}}` : `\\sqrt{${e ? omathToStr(e) : ''}}`;
              }
              if (tag === 'd') {
                const dPr = kids.find(c => localOf(c) === 'dPr');
                const begEl = dPr ? Array.from(dPr.children || []).find(c => localOf(c) === 'begChr') : null;
                const endEl = dPr ? Array.from(dPr.children || []).find(c => localOf(c) === 'endChr') : null;
                const beg = begEl?.getAttribute('m:val') ?? begEl?.getAttribute('val') ?? '(';
                const end = endEl?.getAttribute('m:val') ?? endEl?.getAttribute('val') ?? ')';
                const elems = kids.filter(c => localOf(c) === 'e').map(omathToStr);
                if (beg === '{' && end === '' && elems.length === 1 && elems[0].includes('\\\\')) {
                  return `\\begin{cases}${elems[0]}\\end{cases}`;
                }
                const l = beg === '{' ? '\\{' : (beg || '.');
                const r = end === '}' ? '\\}' : (end || '.');
                return `\\left${l}${elems.join(', ')}\\right${r}`;
              }
              if (tag === 'm') {
                return kids.filter(c => localOf(c) === 'mr')
                  .map(mr => Array.from(mr.children || []).filter(c => localOf(c) === 'e').map(omathToStr).join(' & '))
                  .join(' \\\\ ');
              }
              if (tag === 'bar') {
                const e = kids.find(c => localOf(c) === 'e');
                return `\\overline{${e ? omathToStr(e) : ''}}`;
              }
              return kids.map(omathToStr).join('');
            };
            const walkPara = node => {
              const tag = localOf(node);
              if (tag === 'drawing' || tag === 'pict' || tag === 'pPr' || tag === 'rPr') return '';
              if (tag === 'oMathPara') {
                const maths = Array.from(node.children || []).filter(c => localOf(c) === 'oMath');
                if (maths.length) {
                  return maths.map(m => {
                    const tex = omathToStr(m).trim();
                    return tex ? `$${tex}$` : '';
                  }).filter(Boolean).join(' ');
                }
                const tex = omathToStr(node).trim();
                return tex ? `$${tex}$` : '';
              }
              if (tag === 'oMath') {
                const tex = omathToStr(node).trim();
                return tex ? `$${tex}$` : '';
              }
              if (tag === 't') return node.textContent || '';
              if (tag === 'tab') return ' ';
              if (tag === 'br') return '\n';
              return Array.from(node.children || []).map(walkPara).join('');
            };
            const paras = Array.from(doc.getElementsByTagName('w:p'))
              .map(p => walkPara(p).trim())
              .filter(Boolean);
            return paras.join('\n');
          }
        }
        offset = dataEnd;
      }
      throw new Error('未能从该 .docx 中提取出 XML 段落，请尝试另存为标准 docx 或直接复制正文粘贴。');
    }
    if (name.endsWith('.pdf')) {
      const raw = await file.text();
      const chunks = raw.match(/\(([^()\\]{4,200})\)/g) || [];
      const text = chunks.map(c => c.slice(1, -1)).filter(s => /[\u4e00-\u9fa5A-Za-z0-9]/.test(s)).join('\n');
      if (text.length < 30) {
        throw new Error('检测到该 PDF 为扫描图片版或压缩流格式，建议在 Step 1【拍卷测漏】传图提取或复制 PDF 文本粘贴到下方文本框。');
      }
      return text;
    }
    return await file.text();
  }

  function loadSampleIngestText() {
    $('ingestTargetSelect').value = 'question_bank';
    $('ingestStageSelect').value = 'senior';
    renderIngestSubjectAndNodeSelects();
    $('ingestSubjectSelect').value = 'math';
    $('ingestKbPanel').classList.add('hidden');
    $('ingestQbPanel').classList.remove('hidden');

    $('ingestRawTextInput').value = [
      '1. 已知集合 A = {x | x² - 3x - 4 ≤ 0}，B = {x | y = ln(x - 1)}，则 A ∩ B = （  ）',
      'A. (1, 4]  B. [1, 4]  C. [-1, 4]  D. (1, 4)',
      '【答案】A',
      '【解析】解得 A = [-1, 4]，B = (1, +∞)，故交集为 (1, 4]。',
      '',
      '2. 已知正实数 a, b 满足 a + 2b = 4，则 1/a + 2/b 的最小值为（  ）',
      'A. 9/4  B. 4  C. 5/2  D. 3',
      '【答案】A',
      '【解析】把 a+2b=4 除 4 进行“1 的代换”展开，用基本不等式求最小值。',
      '',
      '3. 已知函数 f(x) = x³ - 3ax² + 2 在 x = 2 处取得极小值，若对任意 x ∈ [-1, 3] 不等式 f(x) ≤ m 恒成立，求实数 a 的值及 m 的最小值。',
      '【答案】a = 1，m 的最小值为 2。',
      '【解析】由 f\'(2) = 0 解出 a = 1，再求导确定闭区间 [-1, 3] 上的最大值即可。'
    ].join('\n');
  }

  async function runIngestPreview() {
    const rawText = $('ingestRawTextInput').value.trim();
    if (!rawText) {
      alert('请先上传试卷文档或点击右上角“载入演练样卷”。');
      return;
    }
    const btn = $('runIngestPreviewBtn');
    btn.disabled = true;
    btn.textContent = '切题分析与三级防重中...';
    try {
      const stage = $('ingestStageSelect').value;
      const subjectKey = $('ingestSubjectSelect').value;
      const res = await apiFetch('/api/v1/admin/ingest-preview', {
        method: 'POST',
        body: JSON.stringify({ rawText, stage, subjectKey })
      });
      ingestPreviewItems = res.items || [];
      const sum = res.summary || {};

      const alertBox = $('ingestDedupAlertBox');
      if (sum.semanticWarningCount > 0 || sum.exactDuplicateCount > 0) {
        alertBox.innerHTML = `<strong>三级防重拦截预警：</strong>共切出 <strong>${sum.total}</strong> 题，其中 <span style="color:var(--red);">精确重复 ${sum.exactDuplicateCount} 题</span>（默认舍弃）、<span style="color:var(--yellow);">语义相似度 ≥ 85% 预警 ${sum.semanticWarningCount} 题</span>（请下方决定“作为重复题舍弃”或“归类为变式训练题”），干净新题 ${sum.cleanCount} 题。`;
        alertBox.classList.remove('hidden');
      } else {
        alertBox.innerHTML = `<strong>切题查重通过：</strong>共切分 <strong>${sum.total}</strong> 道独立单题，未检出重复或高相似题，请核对下方难度与手册标签后点击确认入库。`;
        alertBox.classList.remove('hidden');
      }

      const chapters = bootstrap.catalog?.[stage]?.[subjectKey]?.chapters || [];
      const getNodeOpts = selId => chapters.map(ch => `
        <optgroup label="${escapeHtml(ch.title)}">
          ${(ch.items || []).map(n => `<option value="${escapeHtml(n.nodeId)}" ${n.nodeId === selId ? 'selected' : ''}>${escapeHtml(n.title)}</option>`).join('')}
        </optgroup>
      `).join('');

      $('ingestPreviewWrap').classList.remove('hidden');
      $('ingestPreviewTableBody').innerHTML = ingestPreviewItems.map((it, idx) => {
        const rowCls = it.dedupStatus === 'exact_duplicate' ? 'dedup-row-exact' : (it.dedupStatus === 'semantic_warning' ? 'dedup-row-warn' : '');
        const dedupTag = it.dedupStatus === 'exact_duplicate'
          ? `<span class="badge badge-red">一级拦截 · 100% 文本重复</span>`
          : (it.dedupStatus === 'semantic_warning'
            ? `<span class="badge badge-yellow">二级预警 · 语义相似 ${it.similarityPct}%</span>`
            : `<span class="badge badge-green">查重通过 (${it.similarityPct}%)</span>`);
        const simHint = it.similarTo ? `<div style="font-size:11.5px; color:var(--muted); margin-top:4px;">相似基准题：${escapeHtml(it.similarTo.stem)}</div>` : '';

        return `
          <tr class="${rowCls}">
            <td><strong>#${it.seq}</strong><br><span class="badge badge-navy">${escapeHtml(it.questionType)}</span></td>
            <td>
              <div style="font-size:13px;">${escapeHtml(it.stem)}</div>
              <div style="margin-top:4px;">${dedupTag}</div>
              ${simHint}
            </td>
            <td>
              <select class="select" data-ing-diff="${idx}" style="font-size:12px;">
                <option value="基础" ${it.difficulty === '基础' ? 'selected' : ''}>基础</option>
                <option value="中等" ${it.difficulty === '中等' ? 'selected' : ''}>中等</option>
                <option value="压轴" ${it.difficulty === '压轴' ? 'selected' : ''}>压轴</option>
              </select>
            </td>
            <td>
              <select class="select" data-ing-node="${idx}" style="font-size:12px; min-width:190px;">
                ${getNodeOpts(it.manualNodeId)}
              </select>
            </td>
            <td>
              <select class="select" data-ing-dec="${idx}" style="font-size:12px; min-width:160px;">
                <option value="approve" ${it.defaultDecision === 'approve' ? 'selected' : ''}>✓ 作为标准题入库</option>
                <option value="variant" ${it.defaultDecision === 'variant' ? 'selected' : ''}>★ 归类为变式训练题</option>
                <option value="discard" ${it.defaultDecision === 'discard' ? 'selected' : ''}>✕ 作为重复题舍弃</option>
              </select>
            </td>
          </tr>
        `;
      }).join('');
      renderMathInContainer($('ingestPreviewTableBody'));
    } catch (err) {
      alert(`切题查重失败：${err.message}`);
    } finally {
      btn.disabled = false;
      btn.textContent = '✨ AI 自动切题 · 匹配难度标签 · 一二级防重预览 →';
    }
  }

  async function confirmIngestToBank() {
    if (!ingestPreviewItems.length) return;
    const payload = ingestPreviewItems.map((it, idx) => ({
      ...it,
      difficulty: document.querySelector(`[data-ing-diff="${idx}"]`)?.value || it.difficulty,
      manualNodeId: document.querySelector(`[data-ing-node="${idx}"]`)?.value || it.manualNodeId,
      decision: document.querySelector(`[data-ing-dec="${idx}"]`)?.value || it.defaultDecision
    }));

    try {
      const res = await apiFetch('/api/v1/admin/ingest-commit', {
        method: 'POST',
        body: JSON.stringify({ items: payload })
      });
      $('ingestPreviewWrap').classList.add('hidden');
      $('ingestDedupAlertBox').classList.add('hidden');
      ingestPreviewItems = [];
      await loadAdminOverview();
      alert(`入库完成！\n标准原题入库：${res.approvedCount} 题\n变式训练题入库：${res.variantCount} 题\n已舍弃重复题：${res.discardedCount} 题`);
    } catch (err) {
      alert(`确认入库失败：${err.message}`);
    }
  }

  async function runDeepDedupCleanup() {
    try {
      const res = await apiFetch('/api/v1/admin/deep-dedup-clean', { method: 'POST', body: '{}' });
      await loadAdminOverview();
      alert(`全库深度查重清理完成！\n累计扫描云端题库：${res.scannedCount} 题\n清理精确重复题：${res.exactRemovedCount} 题\n自动归类变式训练题：${res.variantMarkedCount} 题`);
    } catch (err) {
      alert(`深度查重失败：${err.message}`);
    }
  }

  async function saveKbDoc() {
    const title = $('ingestKbTitleInput').value.trim();
    const content = $('ingestKbContentInput').value.trim();
    if (!title || !content) {
      alert('请填写知识库讲义标题与正文内容。');
      return;
    }
    try {
      const res = await apiFetch('/api/v1/admin/kb-save', {
        method: 'POST',
        body: JSON.stringify({
          stage: $('ingestStageSelect').value,
          subjectKey: $('ingestSubjectSelect').value,
          kbCategory: $('ingestKbCategorySelect').value,
          manualNodeId: $('ingestKbNodeSelect').value,
          title,
          contentMarkdown: content
        })
      });
      $('ingestKbTitleInput').value = '';
      $('ingestKbContentInput').value = '';
      await loadAdminOverview();
      alert(`知识库讲义已安全归档！（分类：${res.kbCategory}）`);
    } catch (err) {
      alert(`知识库归档失败：${err.message}`);
    }
  }

  // ==================== 事件绑定 ====================
  function bindEvents() {
    $('openAuthModalBtn')?.addEventListener('click', () => {
      $('authModalBackdrop')?.classList.remove('hidden');
      setTimeout(() => $('accessCodeInput')?.focus(), 40);
    });
    $('closeAuthModalBtn')?.addEventListener('click', () => $('authModalBackdrop')?.classList.add('hidden'));
    $('authModalBackdrop')?.addEventListener('click', e => {
      if (e.target === $('authModalBackdrop')) $('authModalBackdrop').classList.add('hidden');
    });

    $('fillLocalCodeBtn').addEventListener('click', () => {
      $('accessCodeInput').value = $('fillLocalCodeBtn').dataset.hint || 'MXU-LOCAL-DEV';
    });

    $('unlockBtn').addEventListener('click', () => {
      unlockAndBootstrap($('accessCodeInput').value, $('authRoleSelect').value, false);
    });

    $('accessCodeInput').addEventListener('keydown', e => {
      if (e.key === 'Enter') $('unlockBtn').click();
    });

    $('lockAppBtn').addEventListener('click', lockApplication);
    $('openWizardBtn').addEventListener('click', () => openWizard(true));
    $('closeWizardBtn').addEventListener('click', () => $('wizardSection').classList.add('hidden'));

    // 视角切换（学员 vs 管理员）
    ['roleStudentBtn', 'roleAdminBtn'].forEach(id => {
      $(id).addEventListener('click', () => {
        const nextRole = $(id).dataset.role;
        if (nextRole === 'admin' && !canSwitchAdmin) {
          alert('权限不足：请退出锁定后使用管理员专属密码登录，方可切换到名师/管理员视角。');
          return;
        }
        state.role = nextRole;
        sessionStorage.setItem(SESSION_ROLE_KEY, state.role);
        saveState();
        syncRoleUI();
        if (state.activeView === 'viewStep2') renderStep2Manual();
      });
    });

    // 主导航点击
    document.querySelectorAll('#mainNavBar [data-view]').forEach(btn => {
      btn.addEventListener('click', () => switchMainView(btn.dataset.view));
    });

    // 向导 Step 1
    document.querySelectorAll('#wizPane1 [data-category]').forEach(card => {
      card.addEventListener('click', () => {
        state.profile.enrollmentCategory = card.dataset.category;
        document.querySelectorAll('#wizPane1 [data-category]').forEach(c => c.classList.toggle('selected', c === card));
        toggleCategoryPanels();
      });
    });
    $('wizNext1Btn').addEventListener('click', () => setWizardStep(2));

    // 向导 Step 2
    $('sprintSubTypeSelect').addEventListener('change', initSprintRegionSelectors);
    $('sprintProvinceSelect').addEventListener('change', () => onProvinceChanged(true));
    $('sprintCitySelect').addEventListener('change', fetchRegionalSchools);
    $('sprintTrackSelect').addEventListener('change', fetchRegionalSchools);

    $('targetSchoolSelect').addEventListener('change', e => {
      try {
        const list = JSON.parse(e.target.dataset.schools || '[]');
        applySelectedSchool(list[Number(e.target.value)]);
      } catch (_) { /* ignore */ }
    });

    $('aiLookupCutoffBtn').addEventListener('click', lookupUnlistedSchoolCutoff);
    $('adminRefreshCutoffsBtn').addEventListener('click', async () => {
      await fetchRegionalSchools();
      alert('已完成本地区最新年度录取线基准校准！');
    });

    ['artRatioPresetSelect', 'artCultureWeightInput', 'artMajorWeightInput', 'artMajorMaxInput', 'artMajorScoreInput', 'artTargetCombinedInput', 'localMaxScoreInput'].forEach(id => {
      $(id).addEventListener('input', () => {
        if ($('sprintSubTypeSelect').value === 'gaokao_art') updateArtCalculationPreview();
      });
      $(id).addEventListener('change', () => {
        if ($('sprintSubTypeSelect').value === 'gaokao_art') updateArtCalculationPreview();
      });
    });

    $('targetCutoffScoreInput').addEventListener('input', () => {
      if ($('sprintSubTypeSelect').value === 'gaokao_art') {
        $('artTargetCombinedInput').value = $('targetCutoffScoreInput').value;
        updateArtCalculationPreview();
      }
    });

    document.querySelectorAll('#syncConfigPanel [data-growth]').forEach(card => {
      card.addEventListener('click', () => {
        state.profile.growthSubType = card.dataset.growth;
        document.querySelectorAll('#syncConfigPanel [data-growth]').forEach(c => c.classList.toggle('selected', c === card));
      });
    });

    $('wizBack2Btn').addEventListener('click', () => setWizardStep(1));
    $('wizNext2Btn').addEventListener('click', () => setWizardStep(3));

    // 向导 Step 3
    document.querySelectorAll('#wizPane3 [data-rhythm]').forEach(card => {
      card.addEventListener('click', () => {
        const rhythm = card.dataset.rhythm;
        state.profile.studyRhythm = rhythm;
        document.querySelectorAll('#wizPane3 [data-rhythm]').forEach(c => c.classList.toggle('selected', c === card));
        $('hoursPerDayInput').value = rhythm === 'full_time' ? 6.5 : 2.5;
        $('cycleDaysSelect').value = rhythm === 'full_time' ? '1' : '7';
      });
    });

    $('wizBack3Btn').addEventListener('click', () => setWizardStep(2));
    $('calculatePlanBtn').addEventListener('click', () => calculateAndSaveWizard(false));
    $('finishWizardBtn').addEventListener('click', () => calculateAndSaveWizard(true));

    // 第 1 步：任务打卡与拍卷测漏
    $('dailyTaskList').addEventListener('change', e => {
      const idx = e.target.dataset.taskIdx;
      if (idx === undefined) return;
      state.tasks[Number(idx)].done = Boolean(e.target.checked);
      saveState();
      renderStep1Tasks();
    });

    $('addTaskBtn').addEventListener('click', () => {
      const title = $('newTaskTitleInput').value.trim();
      if (!title) return;
      state.tasks.push({ id: 'custom_' + Date.now(), title, duration: '35 分钟', priority: '自定义', done: false });
      $('newTaskTitleInput').value = '';
      saveState();
      renderStep1Tasks();
    });

    $('paperStageSelect').addEventListener('change', populatePaperSubjectHints);
    $('paperDropZone').addEventListener('click', () => $('paperFileInput').click());
    $('paperFileInput').addEventListener('change', e => {
      const f = e.target.files?.[0];
      $('paperFileStatus').textContent = f
        ? `已选文件：${f.name}（${Math.round(f.size / 1024)} KB），准备压缩提取结构`
        : '尚未选择图片文件';
    });

    $('analyzePaperBtn').addEventListener('click', analyzeSelectedPaper);
    $('demoPaperAnalyzeBtn').addEventListener('click', loadDemoPaperStructure);
    $('syncPaperToManualBtn').addEventListener('click', syncPaperResultsToManual);

    // 第 2 步：考点过关手册与消灯
    $('manualStageJuniorBtn').addEventListener('click', () => {
      state.manualStage = 'junior';
      state.manualSubject = 'math';
      openChapterIds.clear();
      saveState();
      renderStep2Manual();
    });
    $('manualStageSeniorBtn').addEventListener('click', () => {
      state.manualStage = 'senior';
      state.manualSubject = 'math';
      openChapterIds.clear();
      saveState();
      renderStep2Manual();
    });

    $('subjectPillsBar').addEventListener('click', e => {
      const btn = e.target.closest('[data-subj]');
      if (!btn) return;
      state.manualSubject = btn.dataset.subj;
      openChapterIds.clear();
      saveState();
      renderStep2Manual();
    });

    $('manualSearchInput').addEventListener('input', renderStep2Manual);
    $('manualLightFilter').addEventListener('change', renderStep2Manual);

    $('saveThresholdsBtn').addEventListener('click', () => {
      const redPct = Math.max(15, Math.min(90, Number($('thRedRateInput').value) || 40));
      const conWrong = Math.max(1, Math.min(10, Number($('thConsecutiveWrongInput').value) || 2));
      const yellowPct = Math.max(1, Math.min(redPct - 1, Number($('thYellowRateInput').value) || 15));
      state.thresholds = {
        redErrorRate: redPct / 100,
        yellowErrorRate: yellowPct / 100,
        redConsecutiveWrong: conWrong
      };
      saveState();
      renderStep2Manual();
    });

    $('manualChaptersContainer').addEventListener('click', e => {
      const chHeader = e.target.closest('[data-toggle-ch]');
      if (chHeader) {
        const chId = chHeader.dataset.toggleCh;
        if (openChapterIds.has(chId)) openChapterIds.delete(chId);
        else openChapterIds.add(chId);
        renderStep2Manual();
        return;
      }
      const packBtn = e.target.closest('[data-open-pack]');
      if (packBtn) {
        openLightClearPackModal(packBtn.dataset.openPack);
        return;
      }
      const bankTrigger = e.target.closest('[data-open-node-bank]');
      if (bankTrigger) {
        openNodeBankModal(bankTrigger.dataset.openNodeBank);
      }
    });

    $('manualChaptersContainer').addEventListener('change', e => {
      const nodeId = e.target.dataset.node;
      const field = e.target.dataset.field;
      if (!nodeId || !field) return;
      const val = Math.max(0, Number(e.target.value) || 0);
      const prev = state.progress[nodeId] || {
        planned_count: 5,
        completed_count: 0,
        wrong_count: 0,
        explained_count: 0,
        consecutive_wrong: 0
      };
      const beforeEv = evaluateNodeProgress(prev);
      const next = { ...prev, [field]: val };
      if (field === 'wrong_count' && val > (next.completed_count || 0)) {
        next.completed_count = val;
      }
      state.progress[nodeId] = next;
      const afterEv = evaluateNodeProgress(next);
      if (beforeEv.light_status === 'red' && afterEv.light_status !== 'red') {
        state.clearedRedCount = (state.clearedRedCount || 0) + 1;
      }
      saveState();
      renderStep2Manual();
    });

    $('closePackDrawerBtn').addEventListener('click', () => $('packDrawerBackdrop').classList.add('hidden'));
    $('packCompleteBtn').addEventListener('click', submitPackRetest);

    $('closeNodeBankDrawerBtn').addEventListener('click', () => $('nodeBankDrawerBackdrop').classList.add('hidden'));
    $('nodeBankDrawerBackdrop').addEventListener('click', e => {
      if (e.target === $('nodeBankDrawerBackdrop')) $('nodeBankDrawerBackdrop').classList.add('hidden');
    });
    if ($('nodeBankSmartAssembleBtn')) {
      $('nodeBankSmartAssembleBtn').addEventListener('click', smartAssembleFromNodeBank);
    }
    if ($('seniorEnQuickHub')) {
      $('seniorEnQuickHub').addEventListener('click', e => {
        const bankBtn = e.target.closest('[data-open-node-bank]');
        if (bankBtn) openNodeBankModal(bankBtn.dataset.openNodeBank);
      });
    }
    if ($('seniorPoliticsQuickHub')) {
      $('seniorPoliticsQuickHub').addEventListener('click', e => {
        const bankBtn = e.target.closest('[data-open-node-bank]');
        if (bankBtn) openNodeBankModal(bankBtn.dataset.openNodeBank);
      });
    }

    if ($('nodeBankDiffFilter')) {
      $('nodeBankDiffFilter').addEventListener('change', e => {
        currentNodeBankState.difficulty = e.target.value || 'all';
        fetchNodeBankPage(1);
      });
    }
    if ($('nodeBankTypeFilter')) {
      $('nodeBankTypeFilter').addEventListener('change', e => {
        currentNodeBankState.qtype = e.target.value || 'all';
        fetchNodeBankPage(1);
      });
    }
    if ($('nodeBankEnCatFilter')) {
      $('nodeBankEnCatFilter').addEventListener('change', e => {
        currentNodeBankState.enCategory = e.target.value || 'all';
        fetchNodeBankPage(1);
      });
    }
    if ($('nodeBankBookFilter')) {
      $('nodeBankBookFilter').addEventListener('change', e => {
        currentNodeBankState.bookFilter = e.target.value || 'all';
        fetchNodeBankPage(1);
      });
    }
    if ($('nodeBankYearFilter')) {
      $('nodeBankYearFilter').addEventListener('change', e => {
        currentNodeBankState.year = e.target.value || 'all';
        fetchNodeBankPage(1);
      });
    }
    if ($('nodeBankPaperFilter')) {
      $('nodeBankPaperFilter').addEventListener('change', e => {
        currentNodeBankState.paperType = e.target.value || 'all';
        fetchNodeBankPage(1);
      });
    }
    if ($('nodeBankToggleAllAnswersBtn')) {
      $('nodeBankToggleAllAnswersBtn').addEventListener('click', () => {
        currentNodeBankState.expandAllAnswers = !currentNodeBankState.expandAllAnswers;
        document.querySelectorAll('#nodeBankQuestionsBody .node-bank-ans-details').forEach(el => {
          el.open = currentNodeBankState.expandAllAnswers;
        });
        $('nodeBankToggleAllAnswersBtn').textContent = currentNodeBankState.expandAllAnswers
          ? '🔼 收起全部答案与解析'
          : '📖 展开全部答案与解析';
      });
    }
    if ($('nodeBankPaginationBar')) {
      $('nodeBankPaginationBar').addEventListener('click', e => {
        const pBtn = e.target.closest('[data-node-bank-page]');
        if (!pBtn || pBtn.disabled) return;
        const targetPage = Number(pBtn.dataset.nodeBankPage || 1);
        if (targetPage >= 1 && targetPage <= currentNodeBankState.totalPages) {
          fetchNodeBankPage(targetPage);
        }
      });
    }
    $('nodeBankQuestionsBody').addEventListener('change', e => {
      const qid = e.target.dataset.nodeBankQid;
      if (!qid) return;
      if (e.target.checked) currentNodeBankState.selectedIds.add(qid);
      else currentNodeBankState.selectedIds.delete(qid);
      const card = e.target.closest('.practice-row');
      if (card) {
        card.style.borderLeftColor = e.target.checked ? 'var(--primary)' : '#d9e2ec';
        card.style.background = e.target.checked ? '#f4f8ff' : '#fff';
      }
      updateNodeBankSelectedCounter();
    });
    $('nodeBankSelectAllBtn').addEventListener('click', () => {
      currentNodeBankState.items.forEach(it => currentNodeBankState.selectedIds.add(it.qId));
      renderNodeBankModal();
    });
    $('nodeBankClearBtn').addEventListener('click', () => {
      currentNodeBankState.selectedIds.clear();
      renderNodeBankModal();
    });
    $('nodeBankAssembleExamBtn').addEventListener('click', assembleExamFromNodeBank);

    // 精品讲义与经典题型展示区筛选与反查
    if ($('kbShowcaseLoadBtn')) $('kbShowcaseLoadBtn').addEventListener('click', () => loadKbShowcase(false));
    if ($('kbReverseSearchBtn')) $('kbReverseSearchBtn').addEventListener('click', () => loadKbShowcase(true));
    if ($('kbFilterKeywordInput')) {
      $('kbFilterKeywordInput').addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          loadKbShowcase(true);
        }
      });
    }
    ['kbFilterGradeSelect', 'kbFilterSubjectSelect', 'kbFilterCategorySelect'].forEach(id => {
      if ($(id)) $(id).addEventListener('change', () => loadKbShowcase(false));
    });
    if ($('kbReverseHintBox')) {
      $('kbReverseHintBox').addEventListener('click', e => {
        const btn = e.target.closest('[data-kb-apply-match]');
        if (!btn) return;
        const [gr, subj] = String(btn.dataset.kbApplyMatch || '').split('|');
        if ($('kbFilterGradeSelect') && gr) $('kbFilterGradeSelect').value = gr;
        if ($('kbFilterSubjectSelect') && subj) $('kbFilterSubjectSelect').value = subj;
        loadKbShowcase(false);
      });
    }
    if ($('kbShowcaseResultsBody')) {
      $('kbShowcaseResultsBody').addEventListener('click', e => {
        const bankBtn = e.target.closest('[data-open-node-bank]');
        if (bankBtn) openNodeBankModal(bankBtn.dataset.openNodeBank);
      });
    }

    // 第 3 步：家长录分、报告输出与管理员润色
    $('addExamScoreBtn').addEventListener('click', () => {
      const examName = $('examNameInput').value.trim();
      const totalScore = Number($('examTotalScoreInput').value);
      const maxScore = Number($('examMaxScoreInput').value) || state.profile.localMaxScore || 680;
      const examDate = $('examDateInput').value || new Date().toISOString().slice(0, 10);
      if (!examName || !Number.isFinite(totalScore)) {
        alert('请填写完整的考试名称与实得总分。');
        return;
      }
      state.examScores.push({
        examName,
        examType: $('examTypeSelect').value,
        examDate,
        totalScore,
        maxScore,
        rankNote: $('examRankNoteInput').value.trim()
      });
      $('examNameInput').value = '';
      $('examTotalScoreInput').value = '';
      $('examRankNoteInput').value = '';
      saveState();
      renderStep3ArchiveAndReport();
    });

    $('examScoreHistoryBody').addEventListener('click', e => {
      const btn = e.target.closest('[data-del-score]');
      if (!btn) return;
      state.examScores.splice(Number(btn.dataset.delScore), 1);
      saveState();
      renderStep3ArchiveAndReport();
    });

    $('refreshReportBtn').addEventListener('click', async () => {
      await renderStep3ArchiveAndReport();
      openLightweightSharePopup('report_generated', `${state.profile.studentName || '学员'}学情诊断报告`);
    });
    $('adminEditCommentaryBtn').addEventListener('click', () => {
      $('adminCommentaryPanel').classList.toggle('hidden');
    });
    $('applyAdminCommentaryBtn').addEventListener('click', () => {
      state.adminPolishedCommentary = $('adminCommentaryTextarea').value.trim();
      saveState();
      refreshHardcoverReport();
    });
    $('resetAdminCommentaryBtn').addEventListener('click', () => {
      state.adminPolishedCommentary = '';
      saveState();
      refreshHardcoverReport();
    });
    $('printReportBtn').addEventListener('click', () => window.print());
    $('exportReportDocxBtn')?.addEventListener('click', async e => {
      if (!window.MingshiDownloads) return;
      const p = state.profile || {};
      const pl = state.plan || {};
      const overall = aggregateStageStats(state.manualStage);
      const priorityNodes = [...overall.redNodes, ...overall.yellowNodes];
      const commentary = $('repCommentaryText')?.textContent?.trim() || state.adminPolishedCommentary || '暂无导师评语';
      const taskLines = (pl.dailyTasks || state.tasks || []).map((t, i) => `${i + 1}. ${t.title}（${t.duration || '45分钟'}）`);

      await window.MingshiDownloads.exportDocx({
        docType: 'study_report',
        genericPayload: {
          title: '考点消灯 · 独家升学规划与过关诊断报告',
          profileName: p.studentName || '艺考学员',
          metaLine: `学员：${p.studentName || '学员'}（${p.grade || ''}）｜ 目标：${pl.effectiveTargetScore ?? p.targetCutoffScore ?? '--'} 分 ｜ 生成日期：${$('repDate')?.textContent || ''}`,
          sections: [
            {
              heading: '一、当前学情摸底与红黄绿灯过关总览',
              calloutTitle: '核心分数与过关统计',
              calloutLines: [
                `考试满分基数：${pl.localMaxScore || p.localMaxScore || 750} 分 ｜ 当前基准分：${pl.baselineScore ?? p.baselineScore ?? '--'} 分 → 目标分：${pl.effectiveTargetScore ?? p.targetCutoffScore ?? '--'} 分（缺口 ${pl.scoreGap ?? 0} 分）`,
                `全科过关灯态：🟢 已过关 ${overall.greenCount} 项 ｜ 🟡 巩固中 ${overall.yellowCount} 项 ｜ 🔴 未过关 ${overall.redCount} 项 ｜ 已消红灯 ${state.clearedRedCount || 0} 项`,
                ...(pl.artCalculation ? [`艺考综合分公式倒推：${pl.artCalculation.formulaDisplay}`] : [])
              ]
            },
            {
              heading: '二、重点薄弱与攻关节点清单（红灯 / 黄灯优先）',
              table: priorityNodes.length ? {
                headers: ['学科 · 考点目录节点', '计划', '已刷', '错题', '讲解', '当前灯态'],
                rows: priorityNodes.slice(0, 30).map(n => [
                  `[${n.subjectLabel}] ${n.chapterTitle} · ${n.title}`,
                  String(n.progress.planned_count),
                  String(n.progress.completed_count),
                  String(n.progress.wrong_count),
                  String(n.progress.explained_count),
                  n.progress.lightLabel || n.progress.light_status
                ]),
                colWidthsPct: [44, 10, 10, 10, 10, 16]
              } : null,
              paragraphs: priorityNodes.length ? [] : ['当前暂无重点红色或黄色预警节点。']
            },
            {
              heading: '三、推荐每日过关任务与系统诊断评语',
              paragraphs: [...taskLines, '', commentary]
            }
          ]
        }
      }, { triggerBtn: e.currentTarget, loadingText: '⏳ 生成 Word...' });
    });
    $('exportLongImageBtn').addEventListener('click', exportReportLongImage);

    // 顶部云端多学员档案同步与切换
    $('syncCloudNowBtn').addEventListener('click', () => syncToCloudNow(false));
    $('newStudentBtn').addEventListener('click', createNewStudentArchive);
    $('cloudStudentSelect').addEventListener('change', e => {
      if (e.target.value) switchCloudStudent(e.target.value);
    });

    // 模块 3：自助与 AI 智能组卷中心事件
    $('examModeManualBtn').addEventListener('click', () => {
      $('examManualPanel').classList.remove('hidden');
      $('examAiPanel').classList.add('hidden');
      $('examModeManualBtn').className = 'btn btn-sm btn-primary';
      $('examModeAiBtn').className = 'btn btn-sm btn-outline';
    });
    $('examModeAiBtn').addEventListener('click', () => {
      $('examManualPanel').classList.add('hidden');
      $('examAiPanel').classList.remove('hidden');
      $('examModeAiBtn').className = 'btn btn-sm btn-accent';
      $('examModeManualBtn').className = 'btn btn-sm btn-outline';
    });

    $('examStageSelect').addEventListener('change', renderExamSubjectOptions);
    $('examSubjectSelect').addEventListener('change', () => {
      checkedExamNodes.clear();
      renderExamNodeChecklist();
    });
    $('examNodeSearchInput').addEventListener('input', renderExamNodeChecklist);
    $('examNodeChecklist').addEventListener('change', e => {
      const nid = e.target.dataset.examNode;
      if (!nid) return;
      if (e.target.checked) checkedExamNodes.add(nid);
      else checkedExamNodes.delete(nid);
    });
    $('examSelectWeakNodesBtn').addEventListener('click', selectWeakManualNodesForExam);
    $('examSelectAllNodesBtn').addEventListener('click', () => {
      document.querySelectorAll('#examNodeChecklist [data-exam-node]').forEach(cb => {
        cb.checked = true;
        checkedExamNodes.add(cb.dataset.examNode);
      });
    });
    $('examClearNodesBtn').addEventListener('click', () => {
      checkedExamNodes.clear();
      renderExamNodeChecklist();
    });

    ['examBasicCountInput', 'examMediumCountInput', 'examHardCountInput', 'examChoiceCountInput', 'examBlankCountInput', 'examFreeCountInput'].forEach(id => {
      if ($(id)) $(id).addEventListener('input', updateExamQuotaSummaryChip);
    });
    updateExamQuotaSummaryChip();
    $('generateManualExamBtn').addEventListener('click', generateManualExam);
    $('generateAiExamBtn').addEventListener('click', generateAiExam);
    $('loadSavedExamBtn').addEventListener('click', loadSavedExamById);
    document.querySelectorAll('[data-ai-preset]').forEach(btn => {
      btn.addEventListener('click', () => {
        $('aiExamPromptInput').value = btn.dataset.aiPreset;
      });
    });

    $('examViewStudentBtn').addEventListener('click', () => {
      examViewMode = 'student';
      renderAssembledExam();
    });
    if ($('examViewAnswerBookBtn')) {
      $('examViewAnswerBookBtn').addEventListener('click', () => {
        examViewMode = 'answer_book';
        renderAssembledExam();
      });
    }
    $('examViewTeacherBtn').addEventListener('click', () => {
      examViewMode = 'teacher';
      renderAssembledExam();
    });
    $('printExamPaperBtn').addEventListener('click', () => window.print());
    $('exportExamPaperDocxBtn')?.addEventListener('click', async e => {
      if (!currentExam || !window.MingshiDownloads) {
        alert('请先在上方生成或加载一套试卷后再导出 Word (.docx)。');
        return;
      }
      const p = state.profile || {};
      const isTeacher = examViewMode === 'teacher';
      const isAnswerBook = examViewMode === 'answer_book';
      const questions = currentExam.questions || [];
      const sections = [
        {
          heading: isTeacher ? '试卷正文与老师逐题深度解析' : '第一部分 · 正式试题卷（请规范作答）',
          questions,
          showAnswers: isTeacher,
          showDeepStudy: false,
          showHandwritingSpace: !isTeacher
        }
      ];
      if (isTeacher) {
        // 老师版附带解析要点
        sections[0].paragraphs = ['说明：本 Word 老师讲评版包含逐题参考答案与解题思路。'];
      }
      if (isAnswerBook && questions.length) {
        sections.push({
          pageBreakBefore: true,
          heading: '第二部分 · 集中参考答案册（供学生自查 / 老师批改）',
          table: {
            headers: ['题号', '考点标签', '参考答案'],
            rows: questions.map((q, idx) => [
              `第 ${idx + 1} 题`,
              `${q.chapterTitle || currentExam.subjectLabel} · ${q.manualNodeTitle || q.questionType || ''}`,
              q.answer || '（见讲评）'
            ]),
            colWidthsPct: [14, 38, 48]
          }
        });
      }
      await window.MingshiDownloads.exportDocx({
        docType: 'exam_paper',
        genericPayload: {
          title: `${currentExam.title || '标准过关测验试卷'}${isTeacher ? '（老师讲评版）' : (isAnswerBook ? '（含答案册）' : '')}`,
          profileName: p.studentName || '铭师学员',
          metaLine: `年级学科：${currentExam.gradeLabel || ''} · ${currentExam.subjectLabel || ''} ｜ 时长：${currentExam.durationMinutes || 90} 分钟 ｜ 满分：${currentExam.totalScore || 100} 分`,
          sections
        }
      }, { triggerBtn: e.currentTarget, loadingText: '⏳ 生成 Word...' });
    });
    $('exportExamImageBtn').addEventListener('click', exportExamLongImage);
    $('examQuestionsList').addEventListener('click', e => {
      const btn = e.target.closest('[data-swap-q]');
      if (!btn) return;
      swapSingleExamQuestion(Number(btn.dataset.swapQ));
    });

    // 顶栏积分钱包快捷按钮
    $('headerWalletBtn').addEventListener('click', () => switchMainView('viewPhase3Preview'));

    // 模块 4：服务模式切换、扣点结算、邀请海报裂变与提现申请
    $('refreshWalletBtn').addEventListener('click', () => loadWalletSummary());
    document.querySelectorAll('#viewPhase3Preview [data-service-mode]').forEach(card => {
      card.addEventListener('click', () => switchServiceMode(card.dataset.serviceMode));
    });
    $('selfStudyConsumeBtn').addEventListener('click', () => {
      executeWalletConsume({ kind: 'self_study', moduleKey: $('selfStudyModuleSelect').value });
    });
    $('triggerPeriodicEvalBtn').addEventListener('click', () => {
      executeWalletConsume({ kind: 'periodic_eval', evalFrequency: $('evalFreqSelect').value });
    });
    ['qaSubModeSelect', 'qaGradeStageSelect', 'qaDurationInput'].forEach(id => {
      $(id).addEventListener('input', updateQaCostPreview);
      $(id).addEventListener('change', updateQaCostPreview);
    });
    $('submitQaConsumeBtn').addEventListener('click', () => {
      executeWalletConsume({
        kind: 'qa_tutoring',
        qaSubMode: $('qaSubModeSelect').value,
        gradeStage: $('qaGradeStageSelect').value,
        durationMinutes: Number($('qaDurationInput').value) || 20
      });
    });

    $('copyInviteLinkBtn').addEventListener('click', async () => {
      const link = $('inviteShareLinkInput').value;
      try {
        await navigator.clipboard.writeText(link);
        alert('专属邀请链接已复制到剪贴板！');
      } catch (_) {
        $('inviteShareLinkInput').select();
      }
    });
    $('generatePosterBtn').addEventListener('click', drawReferralPoster);
    $('downloadPosterBtn').addEventListener('click', () => {
      drawReferralPoster();
      const a = document.createElement('a');
      a.download = `考点消灯_专属推广海报_${walletSummary?.inviteCode || 'MXU'}.png`;
      a.href = $('referralPosterCanvas').toDataURL('image/png');
      a.click();
    });
    $('bindFriendCodeBtn').addEventListener('click', bindFriendInviteCode);
    $('submitWithdrawBtn').addEventListener('click', submitWithdrawRequest);
    if ($('redeemTeamUnlockBtn')) $('redeemTeamUnlockBtn').addEventListener('click', () => redeemWalletPerk('team_unlock_kb'));
    if ($('redeemMilkTeaBtn')) $('redeemMilkTeaBtn').addEventListener('click', () => redeemWalletPerk('milk_tea_voucher'));
    if ($('sharePopupDismissBtn')) $('sharePopupDismissBtn').addEventListener('click', () => $('shareRewardPopupBackdrop').classList.add('hidden'));
    if ($('sharePopupConfirmBtn')) $('sharePopupConfirmBtn').addEventListener('click', claimLightweightShareReward);
    if ($('sharePopupWalletBtn')) {
      $('sharePopupWalletBtn').addEventListener('click', () => {
        $('shareRewardPopupBackdrop').classList.add('hidden');
        switchMainView('viewPhase3Preview');
      });
    }

    // 模块 4：微信充值与报课引导复制 & 二维码占位加载
    if ($('copyStudioWechatBtn')) {
      $('copyStudioWechatBtn').addEventListener('click', async () => {
        const wechatId = ($('studioWechatIdVal')?.textContent || 'kaodian_xiaodeng').trim();
        try {
          await navigator.clipboard.writeText(wechatId);
          $('copyStudioWechatBtn').textContent = '✓ 已复制微信号';
          setTimeout(() => {
            if ($('copyStudioWechatBtn')) $('copyStudioWechatBtn').textContent = '📋 复制微信号';
          }, 2200);
        } catch (_) {
          alert(`官方服务微信号：${wechatId}`);
        }
      });
    }
    if ($('studioWechatQrImg')) {
      const qrImg = $('studioWechatQrImg');
      const qrFallback = $('studioWechatQrFallback');
      const showQr = () => {
        if (qrImg.naturalWidth > 0) {
          qrImg.style.display = 'block';
          if (qrFallback) qrFallback.style.display = 'none';
        }
      };
      const showFallback = () => {
        qrImg.style.display = 'none';
        if (qrFallback) qrFallback.style.display = '';
      };
      qrImg.addEventListener('load', showQr);
      qrImg.addEventListener('error', showFallback);
      if (qrImg.complete) {
        if (qrImg.naturalWidth > 0) showQr();
        else showFallback();
      }
    }

    // 模块 5：管理员总控台 & 智能切题三级去重入库事件
    if ($('exportFullDbBackupBtn')) {
      $('exportFullDbBackupBtn').addEventListener('click', exportFullDatabaseBackup);
    }
    if ($('refreshD1MonitorBtn')) {
      $('refreshD1MonitorBtn').addEventListener('click', loadAdminOverview);
    }
    if ($('d1MonitorSubjectPills')) {
      $('d1MonitorSubjectPills').addEventListener('click', async e => {
        const pill = e.target.closest('[data-drill-kind]');
        if (!pill) return;
        if (!canSwitchAdmin || state.role !== 'admin') {
          alert('权限不足：仅管理员专属密码登录时可展开查看全库题目/讲义明细。');
          return;
        }
        const kind = pill.dataset.drillKind === 'kb' ? 'kb' : 'qb';
        const stage = pill.dataset.stage === 'junior' ? 'junior' : 'senior';
        const subj = pill.dataset.subj || 'math';
        if (d1DrillState.open && d1DrillState.kind === kind && d1DrillState.stage === stage && d1DrillState.subjectKey === subj) {
          closeD1Drilldown();
          return;
        }
        d1DrillState.open = true;
        d1DrillState.kind = kind;
        d1DrillState.stage = stage;
        d1DrillState.subjectKey = subj;
        d1DrillState.page = 1;
        d1DrillState.q = '';
        d1DrillState.chapterId = '';
        await fetchAndRenderD1Drilldown();
      });
    }
    if ($('d1SubjectDrilldownPanel')) {
      const drillPanel = $('d1SubjectDrilldownPanel');
      drillPanel.addEventListener('click', async e => {
        if (e.target.closest('[data-drill-close]')) {
          closeD1Drilldown();
          return;
        }
        const searchBtn = e.target.closest('#d1DrillSearchBtn');
        if (searchBtn) {
          d1DrillState.q = ($('d1DrillSearchInput')?.value || '').trim();
          d1DrillState.chapterId = $('d1DrillChapterSelect')?.value || '';
          d1DrillState.page = 1;
          await fetchAndRenderD1Drilldown();
          return;
        }
        const resetBtn = e.target.closest('#d1DrillResetBtn');
        if (resetBtn) {
          d1DrillState.q = '';
          d1DrillState.chapterId = '';
          d1DrillState.page = 1;
          await fetchAndRenderD1Drilldown();
          return;
        }
        const pageBtn = e.target.closest('[data-drill-page]');
        if (pageBtn && !pageBtn.disabled) {
          d1DrillState.page = Number(pageBtn.dataset.drillPage || 1);
          await fetchAndRenderD1Drilldown();
          return;
        }
        const saveNodeBtn = e.target.closest('[data-q-save-node]');
        if (saveNodeBtn) {
          const qId = saveNodeBtn.dataset.qSaveNode;
          const sel = drillPanel.querySelector(`[data-q-node-select="${CSS.escape(qId)}"]`);
          const nextNodeId = sel ? sel.value : '';
          if (!nextNodeId) return;
          const prevTxt = saveNodeBtn.textContent;
          saveNodeBtn.disabled = true;
          saveNodeBtn.textContent = '⏳ 保存中...';
          try {
            const res = await apiFetch('/api/v1/admin/question-update-node', {
              method: 'POST',
              body: JSON.stringify({ qId, manualNodeId: nextNodeId })
            });
            const tagBadge = drillPanel.querySelector(`[data-q-tag-badge="${CSS.escape(qId)}"]`);
            if (tagBadge) {
              const seqNum = tagBadge.dataset.qSeq || '1';
              tagBadge.textContent = formatManualQuestionLabel({
                seq: seqNum,
                stage: d1DrillState.stage,
                subjectKey: d1DrillState.subjectKey,
                chapterTitle: res.chapterTitle || '',
                manualNodeTitle: res.manualNodeTitle || ''
              });
            }
            saveNodeBtn.textContent = '✓ 已保存';
            setTimeout(() => { saveNodeBtn.textContent = prevTxt; }, 1600);
          } catch (err) {
            alert(`保存标签失败：${err.message}`);
            saveNodeBtn.textContent = prevTxt;
          } finally {
            saveNodeBtn.disabled = false;
          }
          return;
        }
        const delQBtn = e.target.closest('[data-q-delete]');
        if (delQBtn) {
          const qId = delQBtn.dataset.qDelete;
          const tagBadge = drillPanel.querySelector(`[data-q-tag-badge="${CSS.escape(qId)}"]`);
          const labelDesc = tagBadge ? tagBadge.textContent : '该道题目';
          if (!confirm(`将永久移除题库中的【${labelDesc}】。取消可保留原题，继续核对？`)) return;
          if (!confirm(`确认从云端 D1 题库永久删除【${labelDesc}】？删除后不可恢复。`)) return;
          delQBtn.disabled = true;
          try {
            await apiFetch('/api/v1/admin/question-delete', {
              method: 'POST',
              body: JSON.stringify({ qId })
            });
            await Promise.all([fetchAndRenderD1Drilldown(), loadAdminOverview()]);
          } catch (err) {
            alert(`删除题目失败：${err.message}`);
            delQBtn.disabled = false;
          }
          return;
        }
        const viewKbBtn = e.target.closest('[data-kb-view]');
        if (viewKbBtn) {
          const docId = viewKbBtn.dataset.kbView;
          const doc = (d1DrillState.lastKbItems || []).find(x => x.doc_id === docId);
          if (doc) openKbFulltextModal(doc);
          return;
        }
        const delKbBtn = e.target.closest('[data-kb-delete]');
        if (delKbBtn) {
          const docId = delKbBtn.dataset.kbDelete;
          const docObj = (d1DrillState.lastKbItems || []).find(x => x.doc_id === docId);
          const docTitle = docObj?.title || '该份知识库讲义';
          if (!confirm(`将移除云端讲义《${docTitle}》。取消可保留原讲义，继续核对？`)) return;
          if (!confirm(`确认从云端知识库永久删除讲义《${docTitle}》？删除后不可恢复。`)) return;
          delKbBtn.disabled = true;
          try {
            await apiFetch('/api/v1/admin/kb-delete', {
              method: 'POST',
              body: JSON.stringify({ docId })
            });
            await Promise.all([fetchAndRenderD1Drilldown(), loadAdminOverview()]);
          } catch (err) {
            alert(`删除讲义失败：${err.message}`);
            delKbBtn.disabled = false;
          }
        }
      });
      drillPanel.addEventListener('change', async e => {
        if (e.target && e.target.id === 'd1DrillChapterSelect') {
          d1DrillState.chapterId = e.target.value || '';
          d1DrillState.q = ($('d1DrillSearchInput')?.value || '').trim();
          d1DrillState.page = 1;
          await fetchAndRenderD1Drilldown();
        }
      });
      drillPanel.addEventListener('keydown', async e => {
        if (e.key === 'Enter' && e.target && e.target.id === 'd1DrillSearchInput') {
          e.preventDefault();
          d1DrillState.q = (e.target.value || '').trim();
          d1DrillState.chapterId = $('d1DrillChapterSelect')?.value || '';
          d1DrillState.page = 1;
          await fetchAndRenderD1Drilldown();
        }
      });
    }
    $('refreshAdminOverviewBtn').addEventListener('click', loadAdminOverview);
    if ($('refreshAiStatusBtn')) $('refreshAiStatusBtn').addEventListener('click', refreshAiStatusOnly);
    if ($('saveAiConfigBtn')) $('saveAiConfigBtn').addEventListener('click', saveAdminAiConfig);
    if ($('reconcileOpenAiCostsBtn')) {
      $('reconcileOpenAiCostsBtn').addEventListener('click', async () => {
        try {
          const res = await apiFetch('/api/v1/admin/ai/reconcile-costs', { method: 'POST', body: '{}' });
          renderAdminAiCard(res.aiStatus);
          alert(res.supported
            ? `OpenAI Costs 对账完成：组织近 ${res.windowDays} 天记录消耗 $${res.reportedOrgSpendUsd}\n${res.note || ''}`
            : (res.message || '未能调用 Costs 接口。'));
        } catch (err) {
          alert(`对账失败：${err.message}`);
        }
      });
    }
    if ($('exportAiReportJsonBtn')) $('exportAiReportJsonBtn').addEventListener('click', () => downloadOrPrintAiReport('json'));
    if ($('exportAiReportCsvBtn')) $('exportAiReportCsvBtn').addEventListener('click', () => downloadOrPrintAiReport('csv'));
    if ($('printAiReportBtn')) $('printAiReportBtn').addEventListener('click', () => downloadOrPrintAiReport('html'));
    $('adminStudentsTableBody').addEventListener('click', async e => {
      const proxyBtn = e.target.closest('[data-adm-proxy]');
      if (proxyBtn) {
        state.role = 'admin';
        sessionStorage.setItem(SESSION_ROLE_KEY, 'admin');
        await switchCloudStudent(proxyBtn.dataset.admProxy);
        switchMainView('viewStep1');
        return;
      }
      const ptsBtn = e.target.closest('[data-adm-pts]');
      if (ptsBtn) {
        try {
          const sid = ptsBtn.dataset.admPts;
          const delta = Number(ptsBtn.dataset.delta);
          await apiFetch('/api/v1/admin/points-adjust', {
            method: 'POST',
            body: JSON.stringify({ studentId: sid, delta, reason: `管理员后台快捷操作（${delta > 0 ? '+' : ''}${delta}积分）` })
          });
          await loadAdminOverview();
          if (sid === state.studentId) loadWalletSummary();
        } catch (err) { alert(err.message); }
        return;
      }
      const courseBtn = e.target.closest('[data-adm-course]');
      if (courseBtn) {
        try {
          const sid = courseBtn.dataset.admCourse;
          const enable = courseBtn.dataset.enable === '1';
          await apiFetch('/api/v1/admin/toggle-course', {
            method: 'POST',
            body: JSON.stringify({ studentId: sid, courseEnabled: enable })
          });
          await loadAdminOverview();
          if (sid === state.studentId) loadWalletSummary();
        } catch (err) { alert(err.message); }
      }
    });

    $('adminWithdrawalsTableBody').addEventListener('click', async e => {
      const btn = e.target.closest('[data-wd-audit]');
      if (!btn) return;
      try {
        await apiFetch('/api/v1/admin/withdraw-audit', {
          method: 'POST',
          body: JSON.stringify({ withdrawId: btn.dataset.wdAudit, decision: btn.dataset.dec })
        });
        await loadAdminOverview();
        loadWalletSummary();
      } catch (err) { alert(err.message); }
    });

    $('ingestTargetSelect').addEventListener('change', e => {
      const isKb = e.target.value === 'knowledge_base';
      $('ingestKbPanel').classList.toggle('hidden', !isKb);
      $('ingestQbPanel').classList.toggle('hidden', isKb);
    });
    $('ingestStageSelect').addEventListener('change', renderIngestSubjectAndNodeSelects);
    $('ingestSubjectSelect').addEventListener('change', renderIngestSubjectAndNodeSelects);

    $('ingestDropZone').addEventListener('click', () => $('ingestFileInput').click());
    $('ingestFileInput').addEventListener('change', async e => {
      const f = e.target.files?.[0];
      if (!f) return;
      $('ingestFileStatus').textContent = `正在解析文件：${f.name}...`;
      try {
        const text = await extractTextFromUploadedFile(f);
        $('ingestRawTextInput').value = text;
        if ($('ingestTargetSelect').value === 'knowledge_base') {
          $('ingestKbContentInput').value = text;
        }
        $('ingestFileStatus').textContent = `已解析导入《${f.name}》（共提取 ${text.length} 字符）`;
      } catch (err) {
        $('ingestFileStatus').textContent = err.message;
        alert(err.message);
      }
    });

    $('loadSampleIngestBtn').addEventListener('click', loadSampleIngestText);
    $('runIngestPreviewBtn').addEventListener('click', runIngestPreview);
    $('confirmIngestBtn').addEventListener('click', confirmIngestToBank);
    $('runDeepDedupBtn').addEventListener('click', runDeepDedupCleanup);
    $('saveKbDocBtn').addEventListener('click', saveKbDoc);

    // 英语整篇题组双端做题交互 + 五维Tab切换 + 局部/整题/划词三合一笔记代理
    const refreshSplitProgress = (splitBox, splitId) => {
      const reg = enPassageRegistry.get(splitId);
      const pState = enPracticeAnswersMap.get(splitId);
      if (!reg || !pState) return;
      const done = reg.subQuestions.filter(sq => String(pState.answers[sq.no] || '').trim()).length;
      const progEl = splitBox.querySelector(`[data-en-progress="${CSS.escape ? CSS.escape(splitId) : splitId}"]`);
      if (progEl) progEl.textContent = `已作答 ${done}/${reg.subQuestions.length}`;
    };

    const rerenderSplitFromDom = (splitBox, splitId) => {
      const reg = enPassageRegistry.get(splitId);
      if (!reg) return;
      const row = splitBox.closest('.practice-row') || splitBox.parentElement;
      const q = currentNodeBankState.items.find(it => it.qId === reg.qId)
        || (currentExam?.questions || []).find(it => it.qId === reg.qId);
      if (!q) return;
      const safeSvg = sanitizeSafeSvg(q.diagramSvg);
      const imgHtml = renderQuestionImageHtml(q.imageUrl);
      const ctxKey = splitId.replace(/^ensplit_/, '').replace(new RegExp(`_${reg.qId.replace(/[^a-zA-Z0-9_-]/g, '_')}$`), '');
      const tmp = document.createElement('div');
      tmp.innerHTML = renderEnglishStemHtml(q, ctxKey, { safeSvg, imgHtml }).trim();
      const nextEl = tmp.firstElementChild;
      if (nextEl) {
        const wasCollapsed = splitBox.querySelector('.en-passage-pane')?.classList.contains('is-collapsed');
        splitBox.replaceWith(nextEl);
        if (wasCollapsed) nextEl.querySelector('.en-passage-pane')?.classList.add('is-collapsed');
      }
      const details = row?.querySelector('details');
      if (details && enPracticeAnswersMap.get(splitId)?.submitted) {
        details.open = true;
      }
    };

    document.addEventListener('input', e => {
      const gfInp = e.target.closest('.en-gf-input[data-en-gf-input]');
      if (!gfInp) return;
      const splitId = gfInp.dataset.enGfInput;
      const qno = gfInp.dataset.qno;
      const pState = enPracticeAnswersMap.get(splitId) || { answers: {}, submitted: false };
      pState.answers[qno] = gfInp.value;
      enPracticeAnswersMap.set(splitId, pState);
      const splitBox = gfInp.closest('.en-passage-split');
      if (splitBox) {
        const chip = splitBox.querySelector(`[data-en-blank-chip="${CSS.escape ? CSS.escape(qno) : qno}"]`);
        if (chip) {
          const v = gfInp.value.trim();
          chip.textContent = v ? `(${qno}) ${v}` : `(${qno}) ______`;
          chip.classList.toggle('is-filled', Boolean(v));
        }
        refreshSplitProgress(splitBox, splitId);
      }
    });

    document.addEventListener('click', async e => {
      const fontBtn = e.target.closest('[data-en-font]');
      if (fontBtn) {
        enUiPrefs.fontSize = fontBtn.dataset.enFont || 'md';
        document.querySelectorAll('.en-passage-text').forEach(el => {
          el.classList.remove('en-font-sm', 'en-font-md', 'en-font-lg');
          el.classList.add(`en-font-${enUiPrefs.fontSize}`);
        });
        document.querySelectorAll('[data-en-font]').forEach(b => b.classList.toggle('active', b.dataset.enFont === enUiPrefs.fontSize));
        return;
      }

      const paraBtn = e.target.closest('[data-en-toggle-para]');
      if (paraBtn) {
        enUiPrefs.showParaNums = !enUiPrefs.showParaNums;
        document.querySelectorAll('.en-passage-text').forEach(el => el.classList.toggle('hide-para-nums', !enUiPrefs.showParaNums));
        document.querySelectorAll('[data-en-toggle-para]').forEach(b => b.classList.toggle('active', enUiPrefs.showParaNums));
        return;
      }

      const collapseBtn = e.target.closest('[data-en-toggle-collapse]');
      if (collapseBtn) {
        const pane = collapseBtn.closest('.en-passage-pane');
        if (pane) {
          const collapsed = pane.classList.toggle('is-collapsed');
          collapseBtn.textContent = collapsed ? '📖 展开原文' : '📖 收起原文';
        }
        return;
      }

      const choiceBtn = e.target.closest('[data-en-choice]');
      if (choiceBtn) {
        const splitId = choiceBtn.dataset.enChoice;
        const qno = choiceBtn.dataset.qno;
        const val = choiceBtn.dataset.val;
        const pState = enPracticeAnswersMap.get(splitId) || { answers: {}, submitted: false };
        pState.answers[qno] = val;
        enPracticeAnswersMap.set(splitId, pState);
        const subCard = choiceBtn.closest('.en-subq-card');
        if (subCard) {
          subCard.querySelectorAll('[data-en-choice]').forEach(b => b.classList.toggle('selected', b === choiceBtn));
        }
        const splitBox = choiceBtn.closest('.en-passage-split');
        if (splitBox) {
          const chip = splitBox.querySelector(`[data-en-blank-chip="${CSS.escape ? CSS.escape(qno) : qno}"]`);
          if (chip) {
            chip.textContent = `(${qno}) ${val}`;
            chip.classList.add('is-filled');
          }
          refreshSplitProgress(splitBox, splitId);
        }
        return;
      }

      const submitBtn = e.target.closest('[data-en-submit]');
      if (submitBtn) {
        const splitId = submitBtn.dataset.enSubmit;
        const splitBox = submitBtn.closest('.en-passage-split');
        const pState = enPracticeAnswersMap.get(splitId) || { answers: {}, submitted: false };
        pState.submitted = true;
        enPracticeAnswersMap.set(splitId, pState);
        if (splitBox) rerenderSplitFromDom(splitBox, splitId);
        return;
      }

      const resetBtn = e.target.closest('[data-en-reset]');
      if (resetBtn) {
        const splitId = resetBtn.dataset.enReset;
        const splitBox = resetBtn.closest('.en-passage-split');
        enPracticeAnswersMap.set(splitId, { answers: {}, submitted: false });
        if (splitBox) rerenderSplitFromDom(splitBox, splitId);
        return;
      }

      const writingRevealBtn = e.target.closest('[data-en-writing-reveal]');
      if (writingRevealBtn) {
        const row = writingRevealBtn.closest('.practice-row') || writingRevealBtn.closest('.en-writing-card')?.parentElement;
        const details = row?.querySelector('details');
        if (details) {
          details.open = true;
          const wTab = details.querySelector('.en-study-tab-btn[data-en-tab="writing"]');
          if (wTab) wTab.click();
        }
        return;
      }

      const subqPill = e.target.closest('.en-subq-pill[data-en-subq-tab]');
      if (subqPill) {
        const splitBox = subqPill.closest('.en-passage-split');
        if (!splitBox) return;
        const targetNo = subqPill.dataset.enSubqTab;
        splitBox.querySelectorAll('.en-subq-pill').forEach(b => b.classList.toggle('active', b === subqPill));
        splitBox.querySelectorAll('.en-subq-card[data-en-subq-item]').forEach(card => {
          card.classList.toggle('hidden', targetNo !== 'all' && card.dataset.enSubqItem !== targetNo);
        });
        return;
      }

      const tabBtn = e.target.closest('.en-study-tab-btn[data-en-tab]');
      if (tabBtn) {
        const box = tabBtn.closest('.en-study-box');
        if (!box) return;
        const targetTab = tabBtn.dataset.enTab;
        box.querySelectorAll('.en-study-tab-btn').forEach(b => b.classList.toggle('active', b === tabBtn));
        box.querySelectorAll('.en-study-pane').forEach(p => p.classList.toggle('hidden', p.dataset.enPane !== targetTab));
        return;
      }

      const transModeBtn = e.target.closest('[data-en-trans-mode]');
      if (transModeBtn) {
        const mode = transModeBtn.dataset.enTransMode === 'prose' ? 'prose' : 'bilingual';
        enUiPrefs.transMode = mode;
        const pane = transModeBtn.closest('.en-study-pane');
        if (pane) {
          pane.querySelectorAll('[data-en-trans-mode]').forEach(b => b.classList.toggle('active', b.dataset.enTransMode === mode));
          pane.querySelector('.en-trans-bilingual')?.classList.toggle('hidden', mode !== 'bilingual');
          pane.querySelector('.en-trans-prose')?.classList.toggle('hidden', mode !== 'prose');
        }
        return;
      }

      const unitSaveBtn = e.target.closest('[data-en-unit-save]');
      if (unitSaveBtn) {
        await toggleEnglishUnitNote(
          unitSaveBtn.dataset.enUnitSave,
          unitSaveBtn.dataset.unitType,
          unitSaveBtn.dataset.unitId,
          unitSaveBtn
        );
        return;
      }

      const singleWordBtn = e.target.closest('[data-en-save-word]');
      if (singleWordBtn) {
        const ctxKey = singleWordBtn.dataset.enSaveWord;
        const wIdx = Number(singleWordBtn.dataset.wordIdx);
        await saveEnglishVocabNote(ctxKey, [wIdx], singleWordBtn, false);
        return;
      }

      const checkedBtn = e.target.closest('[data-en-save-checked]');
      if (checkedBtn) {
        const ctxKey = checkedBtn.dataset.enSaveChecked;
        const box = checkedBtn.closest('.en-study-box');
        const indices = Array.from(box?.querySelectorAll('.en-vocab-chk:checked') || [])
          .map(el => Number(el.value))
          .filter(Number.isFinite);
        await saveEnglishVocabNote(ctxKey, indices, checkedBtn, false);
        return;
      }

      const allBtn = e.target.closest('[data-en-save-all]');
      if (allBtn) {
        await saveEnglishVocabNote(allBtn.dataset.enSaveAll, [], allBtn, true);
        return;
      }

      const enrichBtn = e.target.closest('[data-en-enrich]');
      if (enrichBtn) {
        await enrichSingleEnglishQuestion(enrichBtn.dataset.enEnrich, enrichBtn);
        return;
      }

      const saveCardBtn = e.target.closest('[data-save-knowledge-card]');
      if (saveCardBtn) {
        await saveKnowledgeCard(saveCardBtn);
        return;
      }

      const histEnrichBtn = e.target.closest('[data-hist-enrich]');
      if (histEnrichBtn) {
        await enrichSingleHistoryQuestion(histEnrichBtn.dataset.histEnrich, histEnrichBtn);
        return;
      }

      const polEnrichBtn = e.target.closest('[data-politics-enrich]');
      if (polEnrichBtn) {
        await enrichSinglePoliticsQuestion(polEnrichBtn.dataset.politicsEnrich, polEnrichBtn);
        return;
      }

      const mathRelatedBtn = e.target.closest('.math-related-node-btn[data-open-node-bank]');
      if (mathRelatedBtn && !mathRelatedBtn.closest('#kbShowcaseResultsBody, #manualChaptersContainer, #seniorEnQuickHub, #seniorPoliticsQuickHub')) {
        openNodeBankModal(mathRelatedBtn.dataset.openNodeBank);
      }
    });

    // 划词浮窗【📌 摘录到笔记】支持鼠标拖选与移动端长按选区
    const hideEnSelectionPopover = () => {
      enCurrentSelectionCtx = null;
      $('enSelectionPopover')?.classList.add('hidden');
    };

    const updateEnSelectionPopover = () => {
      const pop = $('enSelectionPopover');
      if (!pop) return;
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || !sel.rangeCount) {
        hideEnSelectionPopover();
        return;
      }
      const selectedText = String(sel.toString() || '').replace(/\s+/g, ' ').trim();
      if (selectedText.length < 2 || selectedText.length > 800) {
        hideEnSelectionPopover();
        return;
      }
      const range = sel.getRangeAt(0);
      const anchorEl = range.commonAncestorContainer.nodeType === 1
        ? range.commonAncestorContainer
        : range.commonAncestorContainer.parentElement;
      const studyBox = anchorEl?.closest?.('.en-study-box');
      if (!studyBox) {
        hideEnSelectionPopover();
        return;
      }
      const rect = range.getBoundingClientRect();
      if (!rect || (rect.width === 0 && rect.height === 0)) {
        hideEnSelectionPopover();
        return;
      }
      const secEl = anchorEl?.closest?.('[data-en-section]');
      enCurrentSelectionCtx = {
        ctxKey: studyBox.dataset.enCtx || '',
        text: selectedText,
        sectionLabel: secEl?.dataset?.enSection || '英语解析摘录'
      };
      const centerX = Math.max(75, Math.min(window.innerWidth - 75, rect.left + rect.width / 2));
      const topY = rect.top > 54 ? rect.top - 42 : rect.bottom + 8;
      pop.style.left = `${centerX}px`;
      pop.style.top = `${Math.max(8, topY)}px`;
      pop.classList.remove('hidden');
    };

    let enSelDebounce = null;
    document.addEventListener('mouseup', () => setTimeout(updateEnSelectionPopover, 20));
    document.addEventListener('touchend', () => setTimeout(updateEnSelectionPopover, 120));
    document.addEventListener('selectionchange', () => {
      if (enSelDebounce) clearTimeout(enSelDebounce);
      enSelDebounce = setTimeout(updateEnSelectionPopover, 160);
    });
    $('enSelectionSaveBtn')?.addEventListener('mousedown', e => e.preventDefault());
    $('enSelectionSaveBtn')?.addEventListener('click', async e => {
      e.preventDefault();
      e.stopPropagation();
      const pending = enCurrentSelectionCtx;
      if (!pending || !pending.ctxKey || !pending.text) return;
      hideEnSelectionPopover();
      try { window.getSelection()?.removeAllRanges(); } catch (_) {}
      await saveEnglishExcerptNote(pending.ctxKey, pending.text, pending.sectionLabel);
    });

    // 我的学习笔记：筛选、盲测自查、A4 打印与删除
    $('notesRefreshBtn')?.addEventListener('click', loadStudyNotes);
    $('notesSearchBtn')?.addEventListener('click', loadStudyNotes);
    $('notesSubjectFilter')?.addEventListener('change', loadStudyNotes);
    $('notesTypeFilter')?.addEventListener('change', loadStudyNotes);
    $('notesSortFilter')?.addEventListener('change', loadStudyNotes);
    $('notesKeywordInput')?.addEventListener('keydown', e => {
      if (e.key === 'Enter') loadStudyNotes();
    });
    $('notesToggleQuizBtn')?.addEventListener('click', () => {
      studyNotesState.quizMode = !studyNotesState.quizMode;
      renderStudyNotes();
    });
    $('notesPrintBtn')?.addEventListener('click', () => window.print());
    $('exportNotesDocxBtn')?.addEventListener('click', async e => {
      if (!window.MingshiDownloads) return;
      const notes = studyNotesState.notes || [];
      if (!notes.length) {
        alert('当前筛选下暂无可导出的学习笔记或错题收藏。');
        return;
      }
      const p = state.profile || {};
      const sections = notes.map((n, idx) => {
        const mn = n.content?.mathMasterNote;
        const qs = n.content?.questionStudy || n.content?.geoStudy;
        if (mn) {
          return {
            heading: `${idx + 1}. 📒 ${n.title || mn.noteTitle || '数学名师微笔记'}`,
            level: 2,
            paragraphs: [
              mn.noteMarkdown || [mn.coreModel, mn.goldenFormulas, mn.pitfallMnemonic].filter(Boolean).join('\n')
            ]
          };
        }
        if (qs) {
          return {
            heading: `${idx + 1}. ${n.title || '精选题目与深度解析笔记'}`,
            level: 2,
            questions: [{
              subjectLabel: n.subject || '综合',
              stem: qs.stem || '',
              options: qs.options || [],
              answer: qs.answer || '',
              analysis: qs.analysis || ''
            }],
            showAnswers: !studyNotesState.quizMode,
            showHandwritingSpace: Boolean(studyNotesState.quizMode)
          };
        }
        return {
          heading: `${idx + 1}. ${n.title || '学习笔记'}`,
          level: 2,
          paragraphs: [typeof n.content === 'string' ? n.content : JSON.stringify(n.content || {})]
        };
      });

      await window.MingshiDownloads.exportDocx({
        docType: 'study_notes',
        genericPayload: {
          title: `考点消灯 · 个人学习笔记与复习讲义（共 ${notes.length} 条）`,
          profileName: p.studentName || '艺考学员',
          metaLine: `学员：${p.studentName || '艺考学员'} ｜ 模式：${studyNotesState.quizMode ? '盲测自查卷' : '完整复习讲义版'}`,
          sections
        }
      }, { triggerBtn: e.currentTarget, loadingText: '⏳ 生成 Word...' });
    });
    $('studyNotesListBody')?.addEventListener('click', async e => {
      const revealBtn = e.target.closest('[data-note-reveal-word]');
      const maskTarget = e.target.closest('.quiz-mask-target');
      if (revealBtn || (maskTarget && studyNotesState.quizMode)) {
        const card = e.target.closest('.vocab-word-card') || revealBtn?.closest('.study-note-card')?.querySelector('.vocab-word-card');
        if (card) {
          const shown = card.classList.toggle('quiz-revealed');
          const solution = card.querySelector('.geo-note-solution');
          if (solution && studyNotesState.quizMode) {
            const noteId = card.closest('.study-note-card')?.dataset.noteId;
            const content = studyNotesState.notes.find(n => n.id === noteId)?.content;
            const study = content?.questionStudy || content?.geoStudy;
            solution.innerHTML = shown && study ? savedQuestionSolution(study) : '';
            if (shown) renderMathInContainer(solution);
          }
          if (revealBtn) revealBtn.setAttribute('aria-expanded', String(shown));
        }
        return;
      }
      const delBtn = e.target.closest('[data-note-delete]');
      if (delBtn) {
        const noteId = delBtn.dataset.noteDelete;
        const targetNote = studyNotesState.notes.find(note => note.id === noteId);
        const isWrong = targetNote?.noteType === 'wrong_question';
        if (!confirm(isWrong ? '将移除当前错题记录，题库原题不变。继续核对？' : '将移除当前收藏，其他学习笔记不受影响。继续核对？')) return;
        if (!confirm(isWrong ? '确认从错题本中移除这道题吗？' : '确认从我的学习笔记中删除该条收藏吗？')) return;
        delBtn.disabled = true;
        try {
          await apiFetch('/api/notes/delete', {
            method: 'POST',
            body: JSON.stringify({ studentId: getActiveStudentId(), noteId })
          });
          studyNotesState.notes = (studyNotesState.notes || []).filter(n => n.id !== noteId);
          if (targetNote && targetNote.subject === 'en' && !isWrong && targetNote.sourceQuestionId) {
            enSavedNotesMap.delete(targetNote.sourceQuestionId);
            refreshEnglishNoteButtonsInDom(targetNote.sourceQuestionId);
          }
          renderStudyNotes();
        } catch (err) {
          alert(`删除笔记失败：${err.message}`);
          delBtn.disabled = false;
        }
      }
    });

    // 正式协议与声明弹窗事件（登录卡片 + 页面页脚 + 提现规则内链）
    document.querySelectorAll('[data-legal-doc]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.preventDefault();
        e.stopPropagation();
        openLegalModal(btn.dataset.legalDoc);
      });
    });
    $('closeLegalModalBtn').addEventListener('click', closeLegalModal);
    $('confirmLegalModalBtn').addEventListener('click', closeLegalModal);
    $('legalModalBackdrop').addEventListener('click', e => {
      if (e.target === $('legalModalBackdrop')) closeLegalModal();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !$('legalModalBackdrop').classList.contains('hidden')) {
        closeLegalModal();
      }
    });
  }

  // ==================== 正式协议与声明文本库（含政策边界与开源引用说明） ====================
  const LEGAL_DOCS = {
    terms: {
      badge: '服务与版权规范 · 2026-11 版',
      title: '《用户服务协议》',
      meta: '适用范围：考点消灯｜自主提分规划与学习效果检测系统（https://mrxu.uk）全站功能',
      html: `
        <h4>一、平台定位与服务范围</h4>
        <p>本平台（<strong>mrxu.uk</strong>）为<strong>考点消灯｜自主提分规划与学习效果检测系统</strong>，面向艺考生、家长及合作教研老师提供学情摸底诊断、红黄绿灯《考点过关手册》、靶向消灯任务包、印刷体试卷结构识别、自助与 AI 智能组卷、动态成长曲线及个性化冲刺规划工具。</p>
        <p>平台输出的学习计划、薄弱考点分析及诊断报告旨在辅助家庭与老师高效规划学习进度，<strong>不构成任何保分、保录取或考试结果承诺</strong>，亦不替代学校正常课堂教学与教育考试院的官方招考规定。</p>

        <h4>二、四种服务模式与积分充值 / 消耗规则</h4>
        <ul>
          <li><strong>1. 自学模式</strong>：按实际调用的资源模块扣减积分（调取知识库讲义 2 积分、消灯任务包 5 积分、智能组卷出卷 8 积分、生成规划复盘报告 3 积分）。</li>
          <li><strong>2. 答疑模式</strong>：分为“主动提交错题答疑”（基础 8 积分）与“全功能包干：排计划 + 批改 + 只讲错题”（基础 30 积分），结合单次答疑时长（超出 15 分钟部分每 15 分钟加收 4 积分）及学段系数（初中 1.0×、高中 1.2×）自动结算扣减。</li>
          <li><strong>3. 定期测评模式</strong>：支持设定每周、每两周或每月定期测评一次，自动生成阶段诊断报告并登记规划分析课（15 积分 / 次）。</li>
          <li><strong>4. 报课模式（机构学员）</strong>：线下或官方服务号核对开通后，权限有效期内<strong>除“答疑模式”按需单独计点外</strong>，其余题型手册、消灯包、智能组卷、定期测评与规划报告功能均<strong> 0 积分免费畅享</strong>。</li>
        </ul>

        <h4>三、邀请奖励与积分提现规范（含未成年人保护）</h4>
        <ul>
          <li><strong>单层直推与反违规红线</strong>：受邀好友绑定您的专属邀请码后，新人立得 <strong>+10 积分</strong>、邀请人获赠 <strong>+20 积分</strong>；好友后续在平台产生有效积分消耗时，系统自动向邀请人返还消费额的 <strong>10%</strong> 作为积分回馈。本机制严格限定为<strong>单层直接邀请</strong>，绝无多级计酬、无入门门槛费、不做强迫分享解锁；同时<strong>严禁在职中小学老师利用职务之便向本平台有偿介绍生源</strong>。</li>
          <li><strong>积分使用与现金提现</strong>：积分可用于平台内功能消费抵扣，亦可于账户可用余额<strong>满 200 积分</strong>（按 1 积分 = ¥0.5 折算，即 ¥100 起）后发起现金提现申请；申请提交后对应积分暂予冻结，由系统管理员核对收款方式与合规记录后批准打款或驳回全额退分。</li>
          <li><strong>未成年人监护声明</strong>：未满 18 周岁的未成年学员，<strong>必须在父母或其他法定监护人的全程知情、同意及有效监护下使用本平台服务、参与好友邀请活动，并由家长或法定监护人代为审核与申请积分现金提现</strong>。</li>
        </ul>

        <h4>四、原版过关手册与题库版权保护声明（三道锁）</h4>
        <ul>
          <li>本平台收录与研发的各学科《考点过关手册》知识目录树、基础与总结讲义、真题/变式题目库、诊断评语及精装报告排版，均属<strong>考点消灯系统原创及自有教研资产</strong>。</li>
          <li>未经授权访问码验证，严禁以任何技术手段探测、抓取或解析后端 API 目录与地区分数线数据；平台内受保护区域已叠加<strong>禁止右键、禁止选中复制与全屏倾斜防伪水印</strong>（<code>考点消灯｜自主提分规划与学习效果检测系统 · 原创教研</code>）。</li>
          <li><strong>严禁任何机构或个人通过爬虫抓取、录屏翻印、截图传播或二次封装倒卖本平台手册题型与题库内容</strong>，一经发现，平台保留立即终止授权并依法追究著作权及不正当竞争责任的权利。</li>
        </ul>
      `
    },
    privacy: {
      badge: '数据安全红线 · 最小化收集',
      title: '《隐私保护协议》',
      meta: '遵循原则：最小必要、全程脱敏、家长可控、随时撤回删除',
      html: `
        <h4>一、核心隐私红线（绝不收集与读取敏感信息）</h4>
        <p>依据《中华人民共和国个人信息保护法》及未成年人网络保护要求，本平台从架构底层贯彻“非实名体验与最小必要收集”红线：</p>
        <ul>
          <li><strong>零敏感身份收集</strong>：入学建档环节仅需填写学员匿名代号或昵称（如“艺考A18号”）及所在学段，<strong>平台绝不收集、绝不强制要求填写、也不存储学生真实姓名、身份证号、具体就读中小学校名、家庭住址等敏感身份资料</strong>。</li>
          <li><strong>AI 识图拍卷“三不原则”</strong>：上传试卷照片前，页面强制要求家长或老师确认<strong>已物理遮挡学生姓名、考号与学校印记</strong>；后端 AI 模型指令严格限定为<strong>仅提取印刷体题干结构（题号/科目/考点/难度/分值），绝不读取学生手写笔迹与作答内容，绝不由 AI 自动判对错或打分</strong>，所有识别结果强制标注“需人工复核”。</li>
          <li><strong>原图零留存</strong>：拍卷上传的图片仅在 Worker 内存瞬时调用识图模型后立即丢弃，<strong>不写入数据库、不存档至第三方公开图床</strong>。</li>
        </ul>

        <h4>二、云端加密存储与数据隔离机制</h4>
        <ul>
          <li><strong>受保护云端持久化</strong>：学员规划档案、过关统计字段、阶段考分曲线、智能组卷记录及积分流水保存在受访问权限保护的 <strong>Cloudflare D1 数据库</strong>中；所有读写接口均受授权访问码（SHA-256 常量时间校验）及同源安全策略（Same-Origin）严密隔离。</li>
          <li><strong>推广邀请隐私隔离</strong>：推荐关系中，邀请人仅能查看脱敏后的返利积分数量，<strong>绝无权限查看受邀学员的任何成绩、红黄绿灯薄弱清单、上传试卷或规划报告</strong>。</li>
          <li><strong>合规审核边界</strong>：仅在家长主动申请现金提现并勾选确认规则后，于提现表单单独填写必要的核对收款联系方式，该信息仅用于当笔人工打款核对，绝不对外共享或用于商业推销。</li>
        </ul>

        <h4>三、用户查阅、更正与永久删除权利</h4>
        <ul>
          <li>家长及授权老师可在平台内随时修改建档基础信息、校准地区分数线、增删学校阶段考试分数或切换本地/云端工作状态。</li>
          <li>如家长决定停止使用本平台，可随时通过云端删除接口或联系系统客服，申请<strong>彻底注销并永久清除云端 D1 数据库中对应的学员规划档案、过关进度、考分记录与报告文本</strong>（关联子表级联永久删除）。</li>
        </ul>
      `
    },
    sources: {
      badge: '公开口径 · 合规引用说明',
      title: '《数据与引用声明》',
      meta: '涵盖：招考公开参考线边界、基础图表库及 AI 辅助工具许可证说明',
      html: `
        <h4>一、各省市中高考录取分数线与艺考折算数据声明</h4>
        <ul>
          <li><strong>数据来源与用途</strong>：本平台内置的全国主要省市中考总满分与示范高中参照线、全国高考省份选科/985/211/特控参照线以及分省艺考综合分默认折算比例，均整理自<strong>各地省级、市级教育厅与教育考试院公开发布的历史招考政策文件</strong>（如湖北省教育考试院官网 <code>hbea.edu.cn</code>、湖北省教育厅 <code>jyt.hubei.gov.cn</code> 等公开口径）。</li>
          <li><strong>动态修正与兜底说明</strong>：招考政策、加分项及投档线每年随考生人数与试题难度动态变化。对于部分未直接收录的县市高中，系统尝试调用公开口径估算或按省/市重点高中参照档位预填并标注“需人工核对”。<strong>页面已永久保留【当地考试总满分】与【目标校近三年平均线】手动输入框，所有数据仅供前期规划参考，最终一律以当年当地教育考试院及目标院校正式招生简章为准</strong>。</li>
        </ul>

        <h4>二、前端图表引擎与开源组件许可证说明</h4>
        <ul>
          <li><strong>Chart.js v4.4.1（MIT License）</strong>：用于平台第 3 步“阶段分数上升走势折线图”与“多维学情差距雷达图”的可视化绘制；版权归 <code>(c) 2023 Chart.js Contributors</code> 所有。已完整本地化托管于 <code>chart.min.js</code>，不请求外部公共 CDN，确保在校园及家庭网络环境中稳定加载。</li>
          <li><strong>@kurkle/color v0.3.2（MIT License）</strong>：内嵌于 Chart.js 官方构建包内的色彩解析辅助库，版权归 <code>(c) 2023 Jukka Kurkela</code> 所有。</li>
          <li><strong>纯原生离线组件与零外网依赖</strong>：精装规划长图导出、推广海报生成、Word (<code>.docx</code>) 文档文本提取与斜向防伪水印均采用浏览器原生 Canvas 2D、SVG 与标准 Web Streams API 自研实现，未捆绑其他商业闭源或具有传染性开源许可证（如 AGPL-3.0 的 PyMuPDF 等）之运行依赖。</li>
        </ul>

        <h4>三、基础设施、AI 辅助及运行环境说明</h4>
        <ul>
          <li><strong>云端运行时与存储</strong>：全站静态资源、接口路由鉴权及云端永久存档运行于 <strong>Cloudflare Workers</strong> 与 <strong>Cloudflare D1</strong> 托管基础设施。</li>
          <li><strong>AI 结构化辅助边界</strong>：平台服务端统一按“OpenAI 优先（常规结构化/分类/轻度精讲使用 <code>gpt-6-luna</code>，复杂推理与深度教研解析使用 <code>gpt-6.2-sol</code>）→ 赠款预算耗尽/到期或异常时自动切换 Cloudflare Workers AI 备用模型（<code>@cf/mistralai/mistral-small-3.1-24b-instruct</code> / <code>@cf/meta/llama-3.3-70b-instruct-fp8-fast</code> / <code>@cf/meta/llama-3.1-8b-instruct</code>）”路由执行。所有输出均设有服务端 Schema/质量门禁校验、确定性规则兜底与人工复核环节。</li>
        </ul>

        <h4>四、开源项目致谢、设计参考与原创边界声明</h4>
        <ul>
          <li><strong><code>HKUDS/DeepTutor</code>（开源教研工作流设计参考）</strong>：本平台“诊断亮灯 → 讲义精讲 → 靶向练题 → 复测消灯”的教学任务闭环架构与知识驱动交互理念，参考借鉴了开源项目 <code>HKUDS/DeepTutor</code> 的教研闭环方法论，致以诚挚谢意。</li>
          <li><strong><code>WYJ0904/thewyj.uk</code>（开源工程架构参考）</strong>：本平台前后端在 Cloudflare Pages / Workers 边缘轻量部署模式、极简无构建零打包前端组织方式及部分静态交互工程实践方面，参考了开源项目 <code>WYJ0904/thewyj.uk</code> 的轻量级设计思路。</li>
          <li><strong>原创边界声明</strong>：本平台（<code>mrxu.uk</code>）全部核心业务代码均面向<strong>考点消灯｜自主提分规划与学习效果检测系统</strong>业务场景<strong>独立编写</strong>；平台内置的各学科《考点过关手册》知识树、讲义及教研题库均属<strong>考点消灯系统自主教研资产</strong>。平台代码与资产严格遵守开源协议边界，<strong>未直接复制、未照搬或混入任何违反开源许可证（含传染性协议或禁止商用条款）的代码或受版权限制的数据内容</strong>。</li>
        </ul>
      `
    }
  };

  function openLegalModal(docKey) {
    const doc = LEGAL_DOCS[docKey] || LEGAL_DOCS.terms;
    $('legalModalBadge').textContent = doc.badge;
    $('legalModalTitle').textContent = doc.title;
    $('legalModalMeta').textContent = doc.meta;
    $('legalModalBody').innerHTML = doc.html;
    $('legalModalBody').scrollTop = 0;
    $('legalModalBackdrop').classList.remove('hidden');
  }

  function closeLegalModal() {
    $('legalModalBackdrop').classList.add('hidden');
  }

  window.MingshiDeepStudy = {
    renderQuestionPanel(q = {}, ctxKey = 'art_study') {
      const sk = String(q.subjectKey || q.subject_key || '').toLowerCase();
      if (sk === 'math' && (q.mathStudy || (q.math_study_json && String(q.math_study_json).trim().length > 10))) {
        return renderMathStudyPanelHtml(q, ctxKey, { title: q.manualNodeTitle || '高中数学 9 维深度解析', expandAll: true });
      }
      if (sk === 'en' && (q.enStudy || (q.en_study_json && String(q.en_study_json).trim().length > 10))) {
        return renderEnglishStudyPanelHtml(q, ctxKey, { title: q.manualNodeTitle || '高考英语深度精讲' });
      }
      if (sk === 'politics' && (q.politicsStudy || (q.politics_study_json && String(q.politics_study_json).trim().length > 10))) {
        const s = parsePoliticsStudyPayload(q);
        return s.hasRichData ? renderPoliticsStudyPanelHtml(q, ctxKey, { title: q.manualNodeTitle || '高中政治五维解析' }) : '';
      }
      if (sk === 'hist' && (q.histStudy || (q.hist_study_json && String(q.hist_study_json).trim().length > 10))) {
        const s = parseHistoryStudyPayload(q);
        return s.hasRichData ? renderHistoryStudyPanelHtml(q, ctxKey, { title: q.manualNodeTitle || '高中历史五维解析' }) : '';
      }
      return '';
    },
    renderEnglishStemHtml(q = {}, ctxKey = '', opts = {}) {
      return renderEnglishStemHtml(q, ctxKey, opts);
    },
    renderQuestionAnswer(val) {
      return renderQuestionAnswer(val);
    },
    renderQuestionExplanation(val) {
      return renderQuestionExplanation(val);
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    installAntiTheftLocks();
    bindEvents();
    checkAuthStatus();
  });
})();
