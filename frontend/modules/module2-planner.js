// 考点消灯学习平台 (mrxu.uk) · 模块二：智能任务规划（初始定级三入口 + 常态红黄灰智能排程）
(() => {
  'use strict';

  const esc = s => window.MingshiV2Api?.escapeHtml?.(s) ?? String(s ?? '');

  const localUi = {
    period: 'today',
    subjectFilter: 'all',
    limit: 6,
    showBaselineForm: false,
    showQuickQuiz: false,
    quizSubject: 'math',
    quizQuestions: [],
    quizAnswers: {},
    quizHandwritingIds: new Set(),
    hwControllers: new Map()
  };

  function destroyQuizPads() {
    for (const ctrl of localUi.hwControllers.values()) {
      ctrl?.destroy?.();
    }
    localUi.hwControllers.clear();
  }

  function buildQuickQuiz(stage, subjectKey) {
    const store = window.MingshiV2Store;
    const nodes = store.getAllNodesForStage(stage, subjectKey);
    const picked = nodes.slice(0, 6);
    const list = [];
    picked.forEach((nd, idx) => {
      const qs = window.MingshiV2Data.getQuestionsForNode(stage, subjectKey, nd.nodeId, nd.title, 1);
      if (qs[0]) {
        list.push({
          ...qs[0],
          qId: `qz_${nd.nodeId}_${idx}`,
          no: String(idx + 1),
          nodeId: nd.nodeId,
          nodeTitle: nd.title
        });
      }
    });
    localUi.quizQuestions = list;
    localUi.quizAnswers = {};
  }

  function renderArtBlueprintSection(containerEl, state) {
    if (!containerEl) return;
    const store = window.MingshiV2Store;
    const bp = window.MingshiV2Data?.ART_350_TO_520_BLUEPRINT;
    if (!bp) {
      containerEl.innerHTML = '';
      return;
    }

    const kpisHtml = (bp.metrics || []).map(m => `
      <div class="v2-blueprint-kpi">
        <div class="v2-blueprint-kpi-label">${esc(m.label)}</div>
        <div class="v2-blueprint-kpi-val">${esc(m.value)}</div>
        <div class="v2-blueprint-kpi-sub">${esc(m.sub)}</div>
      </div>
    `).join('');

    const rowsHtml = (bp.subjectRows || []).map(r => `
      <tr class="${r.highlight ? 'is-highlight' : ''}">
        <td style="font-weight:800;white-space:nowrap;">${esc(r.subject)}</td>
        <td style="white-space:nowrap;font-weight:700;">
          ${r.baseline}分 ➔ <strong style="color:var(--brand-primary);">${r.target}分</strong>
        </td>
        <td style="white-space:nowrap;">
          <span class="v2-badge ${r.highlight ? 'red' : 'green'}">${esc(r.gain)}</span>
        </td>
        <td style="color:var(--text-sub);line-height:1.6;">${esc(r.strategy)}</td>
      </tr>
    `).join('');

    const timelineHtml = (bp.timeline || []).map(tl => `
      <div class="v2-timeline-card stage-${esc(tl.badgeClass)}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <span class="v2-badge ${esc(tl.badgeClass)}">${esc(tl.stage)}</span>
          <strong style="font-size:15px;color:var(--text-main);">${esc(tl.targetScore)}</strong>
        </div>
        <div style="font-size:15px;font-weight:800;color:var(--text-main);">${esc(tl.weeks)}</div>
        <div style="font-size:14px;color:var(--text-sub);line-height:1.6;">${esc(tl.detail)}</div>
      </div>
    `).join('');

    containerEl.innerHTML = `
      <section class="v2-blueprint-card" id="m2ArtBlueprintSection">
        <!-- 1. 顶部核心战役总览卡片 -->
        <div class="v2-blueprint-hero">
          <span class="v2-badge blue" style="margin-bottom:8px;">艺考文化课提分路线全案 · 高分值确定性拆解</span>
          <h3 class="v2-blueprint-title">${esc(bp.title)}</h3>
          <p class="v2-blueprint-slogan">${esc(bp.slogan)}</p>
          <div class="v2-blueprint-kpis">${kpisHtml}</div>
        </div>

        <!-- 2. 六科精准拆解与提分分配表 -->
        <div style="margin-bottom:18px;">
          <h4 style="margin:0 0 10px;font-size:16.5px;font-weight:800;">六科精准拆解与提分分配表（350分 ➔ 520分怎么算出来的）</h4>
          <div class="v2-blueprint-table-wrap">
            <table class="v2-blueprint-table">
              <thead>
                <tr>
                  <th style="width:160px;">学科</th>
                  <th style="width:155px;">基线 ➔ 目标</th>
                  <th style="width:185px;">提分空间</th>
                  <th>靶向消灯抓分策略</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>
        </div>

        <!-- 3. 三阶段“四色消灯”推进路线图 -->
        <div style="margin-bottom:18px;">
          <h4 style="margin:0 0 10px;font-size:16.5px;font-weight:800;">三阶段“四色消灯”推进路线图</h4>
          <div class="v2-timeline-grid">${timelineHtml}</div>
        </div>

        <!-- 4. 一键转化行动按钮 -->
        <div class="v2-blueprint-cta-bar">
          <div>
            <strong style="font-size:16px;color:var(--text-main);">准备好按这套方案开启冲刺了吗？</strong>
            <div style="font-size:13.5px;color:var(--text-sub);margin-top:2px;">
              一键套用后将自动以 350 分基线点亮模块一首批灯盘，并直接生成今日首批靶向任务前往模块三练习。
            </div>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
            <button type="button" class="v2-btn" id="m2BpCustomScoreBtn">自定义我的分数（修改基线/目标分）</button>
            <button type="button" class="v2-btn v2-btn-primary" id="m2BpApplyStartBtn">一键套用此“350➔520”规划方案并生成今日任务</button>
          </div>
        </div>
      </section>
    `;

    containerEl.querySelector('#m2BpCustomScoreBtn')?.addEventListener('click', () => {
      if (state.stage !== 'art_culture') {
        store.setStage('art_culture');
      }
      localUi.showBaselineForm = true;
      localUi.showQuickQuiz = false;
      const subWrap = document.getElementById('m2SubPanelWrap');
      if (subWrap) {
        renderBaselineForm(subWrap, store.getState());
        subWrap.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
      }
    });

    containerEl.querySelector('#m2BpApplyStartBtn')?.addEventListener('click', async () => {
      const btn = containerEl.querySelector('#m2BpApplyStartBtn');
      if (btn) {
        btn.disabled = true;
        btn.textContent = '正在套用方案并生成今日任务...';
      }
      const res = await store.applyArt350To520BlueprintAndStart();
      window.MingshiV2App?.toast?.(
        `已套用“350➔520”方案：点亮 ${res.updatedCount} 个考点灯，并生成 ${res.pushedCount} 项今日任务`,
        'success'
      );
    });
  }

  function renderBaselineForm(containerEl, state, { onClose, onApplied, subjectKeys, embedded = false, selfOnly = false } = {}) {
    const store = window.MingshiV2Store;
    const subjects = store.getSubjectsForStage(state.stage).filter(subject => !subjectKeys || subjectKeys.includes(subject.key));
    const stageCatalog = store.getStageCatalog(state.stage);
    const savedBaselines = state.subjectBaselines?.[state.stage] || {};
    const savedGoal = state.goalPlanning?.[state.stage] || state.goalPlanning;
    const mastered = new Set(savedGoal?.stage === state.stage ? savedGoal.masteredChapterIds || [] : []);
    const artPreset = state.stage === 'art_culture' && (!embedded || state.scenePreview)
      ? (window.MingshiV2Data?.ART_350_TO_520_BLUEPRINT?.presetScores || {}) : {};

    const rowsHtml = subjects.map(s => {
      const saved = savedBaselines[s.key] || artPreset[s.key] || {};
      const chaps = stageCatalog[s.key]?.chapters || [];
      const defaultScore = (score, share) => score === '' ? '' : store.toWholeScore(score) ?? (embedded ? '' : Math.round((s.maxScore || 100) * share));
      return `
        <div style="border:1px solid var(--border-main);border-radius:12px;padding:14px;margin-bottom:12px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
            <strong style="font-size:15.5px;">${esc(s.label)}（满分 ${s.maxScore || 100} 分）</strong>
            ${selfOnly ? '' : `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
              <label style="font-size:13.5px;">当前分数
                <input type="number" class="v2-input" style="width:96px;display:inline-block;margin-left:4px;"
                       data-base-cur="${esc(s.key)}" min="0" max="${s.maxScore || 150}" step="1" inputmode="numeric"
                       value="${esc(defaultScore(saved.current, 0.72))}">
              </label>
              <label style="font-size:13.5px;">目标分数
                <input type="number" class="v2-input" style="width:96px;display:inline-block;margin-left:4px;"
                       data-base-tgt="${esc(s.key)}" min="0" max="${s.maxScore || 150}" step="1" inputmode="numeric"
                       value="${esc(defaultScore(saved.target, 0.88))}">
              </label>
            </div>`}
          </div>
          <${selfOnly ? 'details' : 'div'} ${selfOnly ? 'class="foundation-self-chapters"' : 'style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;"'}>
            ${selfOnly ? `<summary>查看${esc(s.label)}章节</summary>` : '<span style="font-size:13px;color:var(--text-muted);">勾选已掌握章节，作为自评参考。灯色按实际作答计算。</span>'}
            ${chaps.map(ch => `
              <label style="font-size:13px;background:#F8FAFC;border:1px solid var(--border-main);padding:4px 10px;border-radius:999px;cursor:pointer;">
                <input type="checkbox" data-base-chap="${esc(ch.chapterId)}" style="margin-right:4px;" ${mastered.has(ch.chapterId) ? 'checked' : ''}>${esc(ch.title)}
              </label>
            `).join('')}
          </${selfOnly ? 'details' : 'div'}>
        </div>
      `;
    }).join('');

    containerEl.innerHTML = `
      <div class="v2-card" style="border-color:var(--brand-primary);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <h3 style="margin:0;font-size:17px;font-weight:800;">${selfOnly ? '勾选已掌握的章节' : '填写各科基础与已掌握章节'}</h3>
          <button type="button" class="v2-btn v2-btn-sm" id="m2CloseBaseFormBtn">收起</button>
        </div>
        <p style="margin:0 0 14px;font-size:14px;color:var(--text-sub);">
          ${selfOnly ? '用于初始点亮。已有实测结果的考点按实测判灯。' : '系统将按各科得分率匹配考点基线（高分段点亮绿/黄灯，薄弱分数段标红），勾选章节直接点亮绿灯。'}
        </p>
        ${rowsHtml}
        <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:14px;">
          <button type="button" class="v2-btn v2-btn-primary" id="m2SubmitBaseFormBtn">${selfOnly ? '应用自评至灯盘' : '生成初始考点灯盘并排定任务 →'}</button>
        </div>
      </div>
    `;

    containerEl.querySelector('#m2CloseBaseFormBtn')?.addEventListener('click', () => {
      if (onClose) return onClose();
      localUi.showBaselineForm = false;
      render(document.getElementById('v2ModuleRoot'), store.getState());
    });

    containerEl.querySelector('#m2SubmitBaseFormBtn')?.addEventListener('click', () => {
      for (const input of containerEl.querySelectorAll('[data-base-cur], [data-base-tgt]')) {
        const score = store.toWholeScore(input.value);
        if (score !== null) input.value = String(score);
        if (!input.reportValidity()) return;
      }
      const subjectScores = {};
      if (!selfOnly) subjects.forEach(s => {
        const current = containerEl.querySelector(`[data-base-cur="${s.key}"]`)?.value;
        const target = containerEl.querySelector(`[data-base-tgt="${s.key}"]`)?.value;
        if (embedded && current === '') return;
        subjectScores[s.key] = { current: Number(current || 0), target: target === '' ? null : Number(target || 0), max: s.maxScore || 100 };
      });
      const masteredChapterIds = Array.from(containerEl.querySelectorAll('[data-base-chap]:checked'))
        .map(el => el.getAttribute('data-base-chap'));

      if (embedded && !Object.keys(subjectScores).length && !masteredChapterIds.length) {
        window.MingshiV2App?.toast?.(selfOnly ? '请勾选至少一个已掌握章节。' : '请至少填写一科当前分数或勾选已掌握章节。', 'warn');
        return;
      }
      const res = store.applyBaselineScores({
        stage: state.stage,
        subjectScores,
        masteredChapterIds,
        chapterOnly: selfOnly
      });
      localUi.showBaselineForm = false;
      onApplied?.({ subjectScores, masteredChapterIds });
      window.MingshiV2App?.toast?.(selfOnly ? `已登记 ${res.updatedCount} 个考点的自评结果。` : `已登记 ${res.updatedCount} 个考点的基线评估，并生成今日任务规划。`, 'success');
    });
  }

  function renderQuickQuizPanel(containerEl, state) {
    const store = window.MingshiV2Store;
    // The local template quiz belongs exclusively to the preview. Real students use the scoped bank.
    if (!store.isDemoMode()) {
      destroyQuizPads();
      return window.MingshiV2Modules.ModuleQuickTest.render(containerEl, state, {
        embedded:true, onClose() {
          localUi.showQuickQuiz = false;
          containerEl.replaceChildren();
        }
      });
    }
    const subjects = store.getSubjectsForStage(state.stage);
    if (!subjects.some(s => s.key === localUi.quizSubject)) {
      localUi.quizSubject = subjects[0]?.key || 'math';
    }
    if (!localUi.quizQuestions.length) {
      buildQuickQuiz(state.stage, localUi.quizSubject);
    }

    destroyQuizPads();

    const qHtml = localUi.quizQuestions.map((q, idx) => {
      const hasOpts = Array.isArray(q.options) && q.options.length > 0;
      const ans = localUi.quizAnswers[q.qId] || {};
      return `
        <div class="v2-question-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="v2-badge blue">第 ${idx + 1} 题 · ${esc(q.questionType)}</span>
            <span class="v2-badge gray">考点：${esc(q.nodeTitle)}</span>
          </div>
          <div class="v2-question-stem">${esc(q.stem)}</div>
          ${hasOpts ? `
            <div class="v2-options-list">
              ${q.options.map(opt => {
                const letter = opt.trim().slice(0, 1);
                const selected = ans.picked === letter;
                return `<button type="button" class="v2-option-btn ${selected ? 'selected' : ''}" data-qz-pick="${esc(q.qId)}" data-qz-val="${esc(letter)}">${esc(opt)}</button>`;
              }).join('')}
            </div>
          ` : `
            <div class="v2-hw-box">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;flex-wrap:wrap;gap:6px;">
                <span style="font-size:13px;font-weight:700;color:var(--text-sub);">主观/填空手写区（防误触手写板）</span>
                <div style="display:flex;gap:6px;">
                  <button type="button" class="v2-btn v2-btn-sm" data-qz-undo="${esc(q.qId)}">撤销</button>
                  <button type="button" class="v2-btn v2-btn-sm" data-qz-clear="${esc(q.qId)}">清空</button>
                </div>
              </div>
              <div class="v2-hw-canvas-wrap" data-hw-wrap data-hw-empty="1">
                <canvas class="v2-hw-canvas" data-hw-canvas data-qz-canvas="${esc(q.qId)}"></canvas>
                <div class="v2-hw-placeholder">请用触控笔或鼠标在此作答</div>
              </div>
              <div style="margin-top:8px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                <span style="font-size:13px;color:var(--text-sub);">参考答案：<strong>${esc(q.answer)}</strong> · 自评：</span>
                <button type="button" class="v2-btn v2-btn-sm ${ans.selfMark === 'right' ? 'v2-btn-success' : ''}" data-qz-mark="${esc(q.qId)}" data-qz-status="right">我会做</button>
                <button type="button" class="v2-btn v2-btn-sm ${ans.selfMark === 'wrong' ? 'v2-btn-danger' : ''}" data-qz-mark="${esc(q.qId)}" data-qz-status="wrong">不会/做错</button>
              </div>
            </div>
          `}
        </div>
      `;
    }).join('');

    containerEl.innerHTML = `
      <div class="v2-card" style="border-color:var(--brand-primary);">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
          <h3 style="margin:0;font-size:17px;font-weight:800;">入口二：在线快速摸底测评</h3>
          <div style="display:flex;gap:8px;align-items:center;">
            <select id="m2QuizSubjSelect" class="v2-select" style="width:150px;">
              ${subjects.map(s => `<option value="${esc(s.key)}" ${s.key === localUi.quizSubject ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
            </select>
            <button type="button" class="v2-btn v2-btn-sm" id="m2CloseQuizBtn">收起</button>
          </div>
        </div>
        ${qHtml}
        <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:12px;">
          <button type="button" class="v2-btn v2-btn-primary" id="m2SubmitQuizBtn">提交摸底测评并点亮首批考点灯 →</button>
        </div>
      </div>
    `;

    containerEl.querySelectorAll('canvas[data-qz-canvas]').forEach(canvasEl => {
      const qid = canvasEl.getAttribute('data-qz-canvas');
      const ctrl = window.MingshiHandwritingPad?.mount?.(canvasEl, { lineWidth: 3 });
      if (ctrl) localUi.hwControllers.set(qid, ctrl);
    });

    containerEl.querySelectorAll('[data-qz-undo]').forEach(btn => {
      btn.addEventListener('click', () => localUi.hwControllers.get(btn.getAttribute('data-qz-undo'))?.undo?.());
    });
    containerEl.querySelectorAll('[data-qz-clear]').forEach(btn => {
      btn.addEventListener('click', () => localUi.hwControllers.get(btn.getAttribute('data-qz-clear'))?.clear?.());
    });

    containerEl.querySelectorAll('[data-qz-pick]').forEach(btn => {
      btn.addEventListener('click', () => {
        const qid = btn.getAttribute('data-qz-pick');
        const val = btn.getAttribute('data-qz-val');
        localUi.quizAnswers[qid] = { ...(localUi.quizAnswers[qid] || {}), picked: val };
        renderQuickQuizPanel(containerEl, state);
      });
    });

    containerEl.querySelectorAll('[data-qz-mark]').forEach(btn => {
      btn.addEventListener('click', () => {
        const qid = btn.getAttribute('data-qz-mark');
        const st = btn.getAttribute('data-qz-status');
        localUi.quizAnswers[qid] = { ...(localUi.quizAnswers[qid] || {}), selfMark: st };
        renderQuickQuizPanel(containerEl, state);
      });
    });

    containerEl.querySelector('#m2QuizSubjSelect')?.addEventListener('change', ev => {
      localUi.quizSubject = ev.target.value;
      buildQuickQuiz(state.stage, localUi.quizSubject);
      renderQuickQuizPanel(containerEl, state);
    });

    containerEl.querySelector('#m2CloseQuizBtn')?.addEventListener('click', () => {
      destroyQuizPads();
      localUi.showQuickQuiz = false;
      render(document.getElementById('v2ModuleRoot'), store.getState());
    });

    containerEl.querySelector('#m2SubmitQuizBtn')?.addEventListener('click', async () => {
      const questions = localUi.quizQuestions;
      let gradeAnswerSmart;
      try { ({ gradeAnswerSmart } = await import('/public/shared/grade-answer-smart.mjs')); }
      catch { return window.MingshiV2App?.toast?.('判分暂时无法加载，请重试。', 'warn'); }
      if (localUi.quizQuestions !== questions || !localUi.showQuickQuiz || !containerEl.isConnected) return;
      const results = questions.map(q => {
        const ans = localUi.quizAnswers[q.qId] || {};
        const hasOpts = Array.isArray(q.options) && q.options.length > 0;
        let isCorrect = false;
        if (hasOpts) {
          isCorrect = gradeAnswerSmart(ans.picked, q.answer, { choice: true }).correct;
        } else {
          isCorrect = ans.selfMark === 'right';
        }
        return {
          qId: q.qId,
          nodeId: q.nodeId,
          nodeTitle: q.nodeTitle,
          stage: state.stage,
          subjectKey: localUi.quizSubject,
          questionType: q.questionType,
          stem: q.stem,
          options: q.options || [],
          answer: q.answer,
          analysis: q.analysis,
          isCorrect
        };
      });
      destroyQuizPads();
      localUi.showQuickQuiz = false;
      if (results.some(result => localUi.quizAnswers[result.qId]?.picked || localUi.quizAnswers[result.qId]?.selfMark)) {
        void window.MingshiEnrollmentAttribution?.recordQuickCompletion();
      }
      store.applyQuickQuizResult({
        stage: state.stage,
        subjectKey: localUi.quizSubject,
        questionResults: results
      });
      const okCnt = results.filter(r => r.isCorrect).length;
      window.MingshiV2App?.toast?.(`摸底快测完成（答对 ${okCnt}/${results.length} 题），已点亮首批考点灯并生成规划`, 'success');
    });

    window.MingshiV2App?.renderMath?.(containerEl);
  }

  function render(rootEl, state) {
    const store = window.MingshiV2Store;
    const isDemo = Boolean(store.isDemoMode?.());
    const overview = store.getStageOverviewStats(state.stage, 'all');
    const isColdStart = overview.covered === 0;
    const subjects = store.getSubjectsForStage(state.stage);
    const latestReport = (state.examReports || []).find(r => r.stage === state.stage) || null;
    const stageNameMap = { junior: '初中', senior: '高中', art_culture: '艺考生文化课' };

    if (!isColdStart && (!state.plannedDraft || !state.plannedDraft.length)) {
      store.generateSmartPlan({
        stage: state.stage,
        subjectFilter: localUi.subjectFilter,
        period: localUi.period,
        limit: localUi.limit,
        silent: true
      });
    }

    const threeEntriesHtml = `
      <section class="v2-card" style="${isColdStart ? 'border:1px solid var(--site-border);background:var(--site-surface);' : ''}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
          <div>
            <h3 style="margin:0;font-size:18px;font-weight:800;">
              ${isColdStart ? '请选择一种方式建立您的真实学情基线（点亮首批考点灯）' : (isDemo ? '开启我的专属规划 / 初始定级三入口' : '重新定级 / 补充初始基线')}
            </h3>
            <p style="margin:4px 0 0;font-size:14px;color:var(--text-sub);">
              当前学段：<strong>${stageNameMap[state.stage] || '高中'}</strong> · ${isDemo ? '提交任意定级入口后将自动清空演示数据，建立您的专属记录' : '三种方式任选其一即可快速点亮模块一灯盘'}
            </p>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            ${isDemo ? `<button type="button" class="v2-btn v2-btn-primary v2-btn-sm" id="m2ClearDemoRealBtn">清空演示 · 从零开启专属规划</button>` : ''}
            <div class="v2-seg-group">
              <button type="button" class="v2-seg-btn ${state.stage === 'junior' ? 'active' : ''}" data-m2-stage="junior">初中</button>
              <button type="button" class="v2-seg-btn ${state.stage === 'senior' ? 'active' : ''}" data-m2-stage="senior">高中</button>
              <button type="button" class="v2-seg-btn ${state.stage === 'art_culture' ? 'active' : ''}" data-m2-stage="art_culture">艺考生文化课</button>
            </div>
          </div>
        </div>

        <div class="v2-three-grid">
          <div class="v2-entry-card">
            <div>
              <span class="v2-entry-num">入口一</span>
              <h4 class="v2-entry-title">填写各科基础</h4>
              <p class="v2-entry-desc">输入各科当前分数、目标分数，或直接勾选已掌握章节，按分数段匹配初始考点基线。</p>
            </div>
            <button type="button" class="v2-btn v2-btn-primary" id="m2OpenBaselineBtn">填写基础与已学章节 →</button>
          </div>

          <div class="v2-entry-card">
            <div>
              <span class="v2-entry-num">入口二</span>
              <h4 class="v2-entry-title">在线快速测评</h4>
              <p class="v2-entry-desc">抽取 6 道核心摸底题，支持选项点选与防误触手写快测，自动生成初始学情画像。</p>
            </div>
            <button type="button" class="v2-btn v2-btn-primary" id="m2OpenQuizBtn">开始摸底快测 →</button>
          </div>

          <div class="v2-entry-card">
            <div>
              <span class="v2-entry-num">入口三</span>
              <h4 class="v2-entry-title">上传校内试卷</h4>
              <p class="v2-entry-desc">上传近期学校试卷，识别题目与考点后点选错题，逐题核对再提交。</p>
            </div>
            <button type="button" class="v2-btn" id="m2JumpPaperUploadBtn">去模块四上传校内试卷 →</button>
          </div>
        </div>
      </section>
    `;

    const draftList = state.plannedDraft || [];
    const selectedCount = draftList.filter(d => d.selected !== false).length;

    const normalPlannerHtml = !isColdStart ? `
      <section class="v2-card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:14px;">
          <div>
            <h3 style="margin:0;font-size:18px;font-weight:800;">常态智能任务排程（红灯优先 · 考评联动）</h3>
            <p style="margin:4px 0 0;font-size:14px;color:var(--text-sub);">
              已读取模块一状态：红灯 <strong>${overview.red}</strong> · 黄灯 <strong>${overview.yellow}</strong> · 灰灯 <strong>${overview.gray}</strong>
              ${latestReport ? ` ｜ 最新诊断报告（${esc(latestReport.title)}）得分率 <strong>${latestReport.scoreRate}%</strong>` : ''}
            </p>
          </div>
          <button type="button" class="v2-btn v2-btn-sm" id="m2RegenerateBtn">重新智能排程</button>
        </div>

        <div class="v2-filter-row">
          <div class="v2-seg-group">
            <button type="button" class="v2-seg-btn ${localUi.period === 'today' ? 'active' : ''}" data-m2-period="today">今日靶向任务</button>
            <button type="button" class="v2-seg-btn ${localUi.period === 'week' ? 'active' : ''}" data-m2-period="week">本周冲刺清单</button>
          </div>
          <select id="m2SubjFilterSelect" class="v2-select" style="width:170px;">
            <option value="all" ${localUi.subjectFilter === 'all' ? 'selected' : ''}>全科智能配比</option>
            ${subjects.map(s => `<option value="${esc(s.key)}" ${localUi.subjectFilter === s.key ? 'selected' : ''}>仅看 ${esc(s.label)}</option>`).join('')}
          </select>
          <select id="m2LimitSelect" class="v2-select" style="width:140px;">
            <option value="4" ${localUi.limit === 4 ? 'selected' : ''}>4 个考点</option>
            <option value="6" ${localUi.limit === 6 ? 'selected' : ''}>6 个考点</option>
            <option value="8" ${localUi.limit === 8 ? 'selected' : ''}>8 个考点</option>
          </select>
        </div>

        <div class="v2-plan-grid">
          ${draftList.map((d, idx) => {
            const lightMap = { red: '红灯', yellow: '黄灯', gray: '灰灯', green: '绿灯' };
            return `
              <label style="border:1.5px solid ${d.selected !== false ? 'var(--brand-primary)' : 'var(--border-main)'};border-radius:12px;padding:14px;background:${d.selected !== false ? '#F8FBFF' : '#FFFFFF'};cursor:pointer;display:flex;gap:10px;align-items:flex-start;">
                <input type="checkbox" data-m2-draft="${idx}" ${d.selected !== false ? 'checked' : ''} style="margin-top:4px;">
                <div style="min-width:0;flex:1;">
                  <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
                    <span class="v2-badge ${esc(d.currentLight)}">${lightMap[d.currentLight] || '灰灯'}</span>
                    <span class="v2-badge blue">${esc(d.subjectLabel)}</span>
                  </div>
                  <div style="font-size:15px;font-weight:800;color:var(--text-main);">${esc(d.nodeTitle)}</div>
                  <div style="font-size:13px;color:var(--text-sub);margin-top:4px;">排程依据：${esc(d.reason)}</div>
                </div>
              </label>
            `;
          }).join('')}
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:18px;flex-wrap:wrap;">
          <span style="font-size:14px;color:var(--text-sub);">已选中 <strong>${selectedCount}</strong> 个靶向考点（每个考点匹配 3 道精选练习题）</span>
          <button type="button" class="v2-btn v2-btn-primary" id="m2PushDailyBtn" ${selectedCount === 0 ? 'disabled' : ''}>
            一键推送至【③ 每日靶向执行】 →
          </button>
        </div>
      </section>
    ` : '';

    const currentTier = Number(state.targetScoreTier || 400);
    const currentStudyMode = state.studyMode === 'part_time' ? 'part_time' : 'full_time';
    const strategicLockCardHtml = `
      <section class="v2-card" style="border:1px solid var(--site-border);background:var(--site-surface);">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;">
          <div>
            <span class="v2-badge blue">战略暂缓 · 保留实测灯色</span>
            <h3 style="margin:6px 0 4px;font-size:17.5px;font-weight:800;">设定当前阶段目标分段（自动屏蔽超纲压轴考点）</h3>
            <p style="margin:0;font-size:14px;color:var(--brand-primary);font-weight:700;">
              已为你屏蔽超纲压轴考点（当前共屏蔽 <strong>${overview.lockedGray || 0}</strong> 个，有效总灯数 <strong>${overview.total}</strong> 个），只需攻克核心抢分红灯即可达标
            </p>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;align-items:flex-end;">
            <div class="v2-seg-group" role="group" aria-label="目标分数档位">
              ${[350, 400, 450, 520].map(t => `
                <button type="button" class="v2-seg-btn ${currentTier === t ? 'active' : ''}" data-m2-tier="${t}">
                  ${t === 520 ? '520分冲刺' : `${t}分档`}
                </button>
              `).join('')}
            </div>
            <div class="v2-seg-group" role="group" aria-label="学习管控模式">
              <button type="button" class="v2-seg-btn ${currentStudyMode === 'full_time' ? 'active' : ''}" data-m2-mode="full_time">
                全脱产集训（次日15分钟强制反刍）
              </button>
              <button type="button" class="v2-seg-btn ${currentStudyMode === 'part_time' ? 'active' : ''}" data-m2-mode="part_time">
                线上自主提分模式
              </button>
            </div>
          </div>
        </div>
      </section>
    `;

    rootEl.innerHTML = `
      <div class="v2-module-guide">
        <div>
          <h2 class="v2-guide-title">② 智能任务规划</h2>
          <p class="v2-guide-one-liner">确定当前学情基线，自动生成靶向提分任务</p>
        </div>
        <button type="button" class="v2-btn v2-btn-sm" id="m2BackLightsBtn">查看 ① 考点消灯盘</button>
      </div>

      ${strategicLockCardHtml}
      ${normalPlannerHtml}
      <div id="m2SubPanelWrap"></div>
      ${threeEntriesHtml}
      <div id="m2BlueprintWrap"></div>
    `;

    renderArtBlueprintSection(rootEl.querySelector('#m2BlueprintWrap'), state);

    rootEl.querySelector('#m2BackLightsBtn')?.addEventListener('click', () => store.setActiveModule('lights'));

    rootEl.querySelectorAll('[data-m2-tier]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const tier = Number(btn.getAttribute('data-m2-tier') || 400);
        store.setTargetScoreTier(tier);
        window.MingshiV2Api.syncTargetScoreTier?.({
          studentId: state.studentId || 'stu_v2_local',
          targetScoreTier: tier
        }).catch(() => {});
        const nextOv = store.getStageOverviewStats(store.getState().stage, 'all');
        window.MingshiV2App?.toast?.(`已切换至 ${tier} 分档：已为你屏蔽 ${nextOv.lockedGray || 0} 个超纲压轴考点，只需攻克核心抢分红灯即可达标`, 'success');
      });
    });

    rootEl.querySelectorAll('[data-m2-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-m2-mode');
        store.setStudyMode(mode);
        window.MingshiV2App?.toast?.(
          mode === 'full_time'
            ? '已开启【全脱产集训模式】：每日首次进入模块三将触发 15 分钟强制反刍解锁'
            : '已切换为【线上自主提分模式】',
          'info'
        );
      });
    });

    rootEl.querySelector('#m2ClearDemoRealBtn')?.addEventListener('click', async event => {
      if (!await window.MrxuDialogs.confirmReset(event.currentTarget, 'plan') || !store.isDemoMode?.()) return;
      store.exitDemoMode({ targetModule: 'planner', preserveStage: true });
      window.MingshiV2App?.toast?.('已清空演示数据，请选择定级方式建立您的真实灯盘', 'success');
    });

    rootEl.querySelectorAll('[data-m2-stage]').forEach(btn => {
      btn.addEventListener('click', () => store.setStage(btn.getAttribute('data-m2-stage')));
    });

    rootEl.querySelector('#m2OpenBaselineBtn')?.addEventListener('click', () => {
      localUi.showBaselineForm = true;
      localUi.showQuickQuiz = false;
      renderBaselineForm(rootEl.querySelector('#m2SubPanelWrap'), state);
    });

    rootEl.querySelector('#m2OpenQuizBtn')?.addEventListener('click', () => {
      localUi.showQuickQuiz = true;
      localUi.showBaselineForm = false;
      if (store.isDemoMode()) buildQuickQuiz(state.stage, localUi.quizSubject);
      renderQuickQuizPanel(rootEl.querySelector('#m2SubPanelWrap'), state);
    });

    rootEl.querySelector('#m2JumpPaperUploadBtn')?.addEventListener('click', () => {
      store.setActiveModule('exam', { examSubTab: 'upload' });
    });

    if (localUi.showBaselineForm) {
      renderBaselineForm(rootEl.querySelector('#m2SubPanelWrap'), state);
    } else if (localUi.showQuickQuiz) {
      renderQuickQuizPanel(rootEl.querySelector('#m2SubPanelWrap'), state);
    }

    rootEl.querySelectorAll('[data-m2-period]').forEach(btn => {
      btn.addEventListener('click', () => {
        localUi.period = btn.getAttribute('data-m2-period');
        store.generateSmartPlan({
          stage: state.stage,
          subjectFilter: localUi.subjectFilter,
          period: localUi.period,
          limit: localUi.limit
        });
      });
    });

    rootEl.querySelector('#m2SubjFilterSelect')?.addEventListener('change', ev => {
      localUi.subjectFilter = ev.target.value;
      store.generateSmartPlan({
        stage: state.stage,
        subjectFilter: localUi.subjectFilter,
        period: localUi.period,
        limit: localUi.limit
      });
    });

    rootEl.querySelector('#m2LimitSelect')?.addEventListener('change', ev => {
      localUi.limit = Number(ev.target.value || 6);
      store.generateSmartPlan({
        stage: state.stage,
        subjectFilter: localUi.subjectFilter,
        period: localUi.period,
        limit: localUi.limit
      });
    });

    rootEl.querySelector('#m2RegenerateBtn')?.addEventListener('click', () => {
      store.generateSmartPlan({
        stage: state.stage,
        subjectFilter: localUi.subjectFilter,
        period: localUi.period,
        limit: localUi.limit
      });
      window.MingshiV2App?.toast?.('已按最新灯盘与诊断报告重排任务清单', 'success');
    });

    rootEl.querySelectorAll('[data-m2-draft]').forEach(chk => {
      chk.addEventListener('change', () => {
        const idx = Number(chk.getAttribute('data-m2-draft'));
        if (state.plannedDraft[idx]) {
          state.plannedDraft[idx].selected = chk.checked;
          store.notify('draft_selection_changed');
        }
      });
    });

    rootEl.querySelector('#m2PushDailyBtn')?.addEventListener('click', async () => {
      const pushed = await store.pushPlanToDaily(state.plannedDraft);
      window.MingshiV2App?.toast?.(`已推送 ${pushed.length} 个靶向考点任务到【③ 每日靶向执行】`, 'success');
    });
  }

  window.MingshiV2Modules = window.MingshiV2Modules || {};
  window.MingshiV2Modules.Module2Planner = { render, renderBaselineForm };
})();
