// 考点消灯学习平台 (mrxu.uk) · 模块三：每日靶向执行（方案A 线上手写直做 / 方案B 下载打印+3秒极速回填）
(() => {
  'use strict';

  const esc = s => window.MingshiV2Api?.escapeHtml?.(s) ?? String(s ?? '');

  function juniorQuestionFigure(question) {
    if (!question.manualNodeId?.startsWith('junior_math_pep_')) return '';
    if (question.diagramSvg) {
      const source = `data:image/svg+xml,${encodeURIComponent(question.diagramSvg)}`;
      return `<img class="junior-question-figure" src="${esc(source)}" alt="题目配图">`;
    }
    if (question.imageUrl) {
      try {
        const source = new URL(question.imageUrl, window.location.origin);
        if (['http:', 'https:'].includes(source.protocol)) {
          return `<img class="junior-question-figure" src="${esc(source.href)}" alt="题目配图">`;
        }
      } catch (_) {}
    }
    return '';
  }

  const localUi = {
    expandedTaskIds: new Set(),
    matrixOpenTaskIds: new Set(),
    // taskId -> { qId -> { picked, selfMark, aiFeedback, aiPassed, showAnswer } }
    taskAnswers: {},
    hwControllers: new Map(),
    showcaseKey: 'math',
    showcaseExpandedMothers: new Set(['math_1', 'en_1']),
    showcaseTryWriting: false,
    showcaseTryFeedback: '',
    showcaseWrongMap: {
      math: new Set(['demo_m3_q2']),
      en: new Set(['demo_en_q2'])
    },
    showcaseHwController: null,
    showEmptyRealShowcase: true
  };
  let padRoot;

  function destroyPads() {
    for (const [key, ctrl] of localUi.hwControllers) {
      const [tid, qid] = key.split('::');
      const answer = getTaskAnswerState(tid, qid);
      answer.strokes = ctrl.getStrokes();
      ctrl?.destroy?.();
    }
    localUi.hwControllers.clear();
    if (localUi.showcaseHwController) {
      localUi.showcaseHwController.destroy?.();
      localUi.showcaseHwController = null;
    }
  }

  function getTaskAnswerState(taskId, qId) {
    localUi.taskAnswers[taskId] = localUi.taskAnswers[taskId] || {};
    localUi.taskAnswers[taskId][qId] = localUi.taskAnswers[taskId][qId] || {};
    return localUi.taskAnswers[taskId][qId];
  }

  function evaluateQuestionCorrect(q, ansState) {
    const hasOpts = Array.isArray(q.options) && q.options.length > 0;
    if (ansState.selfMark === 'right') return true;
    if (ansState.selfMark === 'wrong') return false;
    if (typeof ansState.aiPassed === 'boolean') return ansState.aiPassed;
    if (hasOpts && ansState.picked) {
      return window.gradeAnswerSmart(ansState.picked, choiceAnswer(q.answer) || q.answer,
        { choice: true, maxChoice: 'H', subject: q.subjectKey, questionType: q.questionType, prompt: q.stem }).correct;
    }
    return false;
  }

  function choiceAnswer(value) {
    return String(value || '').normalize('NFKC').toUpperCase().trim()
      .match(/^(?:(?:参考)?答案\s*[:：]\s*)?([A-H](?:[、,，\s]*[A-H])*)(?![A-Z])/)?.[1]
      ?.match(/[A-H]/g)?.sort().join('') || '';
  }

  function questionSolution(question) {
    return `<div><strong>标准答案：</strong>${esc(question.answer)}</div>
      ${window.MingshiV2NineDimensions?.render(question) || `<div style="margin-top:4px;"><strong>解析思路：</strong>${esc(question.analysis || '结合核心考点定理逐步推演。')}</div>`}`;
  }

  function renderTaskQuestionsHtml(task, scoped) {
    const questions = task.questions || [];
    return questions.map((q, idx) => {
      const ans = getTaskAnswerState(task.taskId, q.qId);
      const hasOpts = Array.isArray(q.options) && q.options.length > 0;
      const padKey = `${task.taskId}::${q.qId}`;
      return `
        <div class="v2-question-card"${scoped ? ` data-daily-drill="${idx}" tabindex="-1"` : ''}>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="v2-badge blue">第 ${idx + 1} 题 · ${esc(q.questionType || '综合')} · ${esc(q.difficulty || '中等')}</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${scoped && q.qId && window.CommandPalette ? `<button type="button" class="v2-btn v2-btn-sm" data-m3-question-detail="${esc(q.qId)}">题目详情</button>` : ''}
              <button type="button" class="v2-btn v2-btn-sm" data-m3-toggle-ans="${esc(padKey)}">
                ${ans.showAnswer ? '隐藏参考解析' : '查看参考解析'}
              </button>
            </div>
          </div>
          <div class="v2-question-stem">${esc(q.stem)}</div>
          ${juniorQuestionFigure(q)}

          ${hasOpts ? `
            <div class="v2-options-list">
              ${q.options.map((opt, optionIndex) => {
                const label = String(opt?.text || opt?.label || opt);
                const letter = String(opt?.key || label.match(/^\s*([A-H])\s*[.．、:：)）]/i)?.[1] || String.fromCharCode(65 + optionIndex)).toUpperCase();
                const selected = ans.picked?.includes(letter);
                return `<button type="button" class="v2-option-btn ${selected ? 'selected' : ''}" data-m3-pick="${esc(padKey)}" data-m3-val="${esc(letter)}" data-drill-option="${esc(letter)}" aria-pressed="${Boolean(selected)}">${esc(label)}</button>`;
              }).join('')}
            </div>
          ` : ''}

          <div class="v2-hw-box">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
              <span style="font-size:13px;font-weight:700;color:var(--text-sub);">防误触手写作答区（仅响应笔/鼠标）</span>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                ${document.fullscreenEnabled ? `<button type="button" class="v2-btn v2-btn-sm" data-m3-fullscreen="${esc(padKey)}">全屏手写</button>` : ''}
                <button type="button" class="v2-btn v2-btn-sm" data-m3-hw-undo="${esc(padKey)}">撤销</button>
                <button type="button" class="v2-btn v2-btn-sm" data-m3-hw-clear="${esc(padKey)}">清空</button>
                <button type="button" class="v2-btn v2-btn-primary v2-btn-sm" data-m3-hw-verify="${esc(padKey)}">提交手写核验</button>
              </div>
            </div>
            <div class="v2-hw-canvas-wrap" data-hw-wrap data-hw-empty="1">
              <canvas class="v2-hw-canvas" data-hw-canvas data-m3-canvas="${esc(padKey)}"></canvas>
              <div class="v2-hw-placeholder">请用触控笔或鼠标书写解题步骤或答案</div>
            </div>
            ${ans.aiFeedback ? `
              <div class="notice-box ${ans.aiPassed === false ? 'warn' : ''}" style="margin-top:8px;">
                ${ans.aiRecognized ? `<div>识别内容：<code>${esc(ans.aiRecognized)}</code></div>` : ''}
                <div>${esc(ans.aiFeedback)}</div>
              </div>
            ` : ''}
            <div style="margin-top:8px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <span style="font-size:13px;color:var(--text-sub);">核对标记：</span>
              <button type="button" class="v2-btn v2-btn-sm ${ans.selfMark === 'right' ? 'v2-btn-success' : ''}" data-m3-mark="${esc(padKey)}" data-m3-status="right">我做对了</button>
              <button type="button" class="v2-btn v2-btn-sm ${ans.selfMark === 'wrong' ? 'v2-btn-danger' : ''}" data-m3-mark="${esc(padKey)}" data-m3-status="wrong">做错了 / 不会做</button>
            </div>
          </div>

          ${ans.showAnswer ? `
            <div class="notice-box" style="margin-top:10px;">
              ${questionSolution(q)}
            </div>
          ` : ''}
          ${scoped ? `<p class="qb-message" role="status" data-daily-drill-grade>${esc(ans.keyboardFeedback || '')}</p>${window.MingshiDrillShortcuts?.hint || ''}` : ''}
        </div>
      `;
    }).join('');
  }

  function buildDemoHandwritingSvg(hwDemo) {
    const lines = hwDemo?.stepsSvgLines || [];
    const linesSvg = lines.map((ln, idx) => {
      const yBase = ln.y || (34 + idx * 46);
      const color = ln.ok ? '#16A34A' : '#DC2626';
      const bgMark = ln.ok ? '#DCFCE7' : '#FEE2E2';
      return `
        <line x1="14" y1="${yBase + 12}" x2="626" y2="${yBase + 12}" stroke="#E2E8F0" stroke-width="1" stroke-dasharray="4 4"/>
        <text x="16" y="${yBase}" font-family="'KaiTi','STKaiti','Microsoft YaHei',sans-serif" font-size="13" font-weight="600" fill="#1E293B">${esc(ln.hand)}</text>
        ${!ln.ok ? `<ellipse cx="195" cy="${yBase - 4}" rx="172" ry="14" fill="none" stroke="#DC2626" stroke-width="1.8" stroke-dasharray="5 3"/>` : ''}
        <rect x="384" y="${yBase - 15}" width="244" height="22" rx="6" fill="${bgMark}" stroke="${color}" stroke-width="1"/>
        <text x="392" y="${yBase}" font-family="'Microsoft YaHei',sans-serif" font-size="11.5" font-weight="700" fill="${color}">${esc(ln.mark)}</text>
      `;
    }).join('');

    return `
      <svg viewBox="0 0 640 168" width="100%" style="display:block;background:#FFFFFF;" aria-label="模拟学生手写与AI红笔批改实景">
        <rect x="0" y="0" width="640" height="168" fill="#FFFFFF"/>
        ${linesSvg}
      </svg>
    `;
  }

  function renderDemoShowcaseCard(containerEl, store, { isEmptyRealPreview = false } = {}) {
    if (!containerEl) return;
    const showcases = window.MingshiV2Data?.MODULE3_DEMO_SHOWCASES || [];
    if (!showcases.length) {
      containerEl.innerHTML = '';
      return;
    }
    const sc = showcases.find(x => x.key === localUi.showcaseKey) || showcases[0];
    const wrongSet = (localUi.showcaseWrongMap[sc.key] ||= new Set(
      (sc.matrixQuestions || []).filter(m => m.defaultWrong).map(m => m.qId)
    ));

    const totalM = (sc.matrixQuestions || []).length;
    const wrongItems = (sc.matrixQuestions || []).filter(m => wrongSet.has(m.qId));
    const rightCount = Math.max(0, totalM - wrongItems.length);
    const groupAcc = totalM ? Number((100 * rightCount / totalM).toFixed(2)) : '—';
    const light = globalThis.MrxuAccuracy.accuracyLight(rightCount, totalM);
    const description = { green:'绿灯（已过关 ≥90%）', yellow:'黄灯（待巩固 80% 至不足 90%）', red:'红灯（仍需巩固）', gray:'灰灯（未作答）' };
    const nextLightBadge = `<span class="v2-badge ${light}">${description[light]}</span>`;

    const tabsHtml = showcases.map(item => `
      <button type="button"
              class="v2-tab-pill ${item.key === sc.key ? 'active' : ''}"
              data-m3-sc-key="${esc(item.key)}" aria-pressed="${item.key === sc.key}">
        ${esc(item.tabLabel.replace(/^(?:📐|🔤)\s*/u, ''))}
      </button>
    `).join('');

    const questionsHtml = (sc.questions || []).map(q => {
      const mKey = `${sc.key}_${q.no}`;
      const isExpanded = localUi.showcaseExpandedMothers.has(mKey);
      const mm = q.motherModel || {};
      return `
        <div class="v2-question-card" style="margin-bottom:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="v2-badge blue">第 ${q.no} 题 · ${esc(q.tag)}</span>
            <button type="button" class="v2-btn v2-btn-sm" data-m3-sc-mother="${esc(mKey)}">
              ${isExpanded ? '收起母题拆解 ▴' : '展开【考点母题拆解卡片】 ▾'}
            </button>
          </div>
          <div class="v2-question-stem">${esc(q.stem)}</div>
          ${(q.options || []).length ? `
            <div class="v2-options-list">
              ${q.options.map(opt => `<div class="v2-option-btn" style="cursor:default;">${esc(opt)}</div>`).join('')}
            </div>
          ` : ''}

          ${isExpanded ? `
            <div class="v2-mother-card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <strong style="font-size:15px;color:#1E3A8A;">考点母题拆解卡片（拒绝死答案 · 讲透教材溯源与破题步骤）</strong>
                <span class="v2-badge blue">${esc(mm.textbookLoc)}</span>
              </div>
              <div class="v2-mnemonic-box">破题口诀：${esc(mm.mnemonic)}</div>
              <ol class="v2-mother-steps">
                ${(mm.steps || []).map(st => `<li>${esc(st)}</li>`).join('')}
              </ol>
              <div style="margin-top:8px;font-size:13.5px;color:#991B1B;background:#FEF2F2;padding:6px 10px;border-radius:6px;border:1px solid #FECACA;">
                <strong>高频易错雷区：</strong>${esc(mm.trap)} ｜ <strong>标准答案：</strong>${esc(q.answer)}
              </div>
            </div>
          ` : ''}
        </div>
      `;
    }).join('');

    const matrixCellsHtml = (sc.matrixQuestions || []).map(mq => {
      const isWrong = wrongSet.has(mq.qId);
      return `
        <button type="button"
                class="v2-matrix-cell ${isWrong ? 'is-wrong' : ''}"
                data-m3-sc-mq="${esc(mq.qId)}">
          <div>第 ${esc(mq.no)} 题</div>
          <small>${isWrong ? '错题/不会' : '做对'}</small>
        </button>
      `;
    }).join('');

    containerEl.innerHTML = `
      <section class="v2-showcase-card" id="v2M3DemoShowcaseCard">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:14px;">
          <div>
            <span class="sample-kicker">${isEmptyRealPreview ? '练习预览' : '练习示例'} · 350 → 520 分</span>
            <h3 class="sample-title">${esc(sc.topicTitle)}</h3>
          </div>
          <div class="v2-tab-pills">${tabsHtml}</div>
        </div>

        <!-- ① 靶向任务由来标签 -->
        <div class="v2-provenance-bar">
          <span>${esc(sc.provenanceTag)}</span>
          <span class="v2-badge red">当前待消：红灯 (${sc.beforeAccuracy}%)</span>
        </div>

        <!-- ② 精选真题与母题精讲区 -->
        <div style="margin-bottom:16px;">
          <h4 style="margin:0 0 10px;font-size:16px;font-weight:800;">真题与解题方法</h4>
          ${questionsHtml}
        </div>

        <!-- ③ 双轨做题实景演示（左轨手写批改 + 右轨打印讲义与3秒回填） -->
        <div style="margin-bottom:16px;">
          <h4 style="margin:0 0 8px;font-size:16px;font-weight:800;">选择作答方式</h4>
          <div class="v2-dual-track">
            <!-- 左轨：线上手写直做实录 -->
            <div class="v2-track-panel">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <strong style="font-size:15px;color:#1E3A8A;">左轨 · 线上手写直做实录</strong>
                <span class="v2-badge red">${esc(sc.handwritingDemo.scoreText)}</span>
              </div>

              ${localUi.showcaseTryWriting ? `
                <div>
                  <div class="v2-hw-canvas-wrap" data-hw-wrap data-hw-empty="1" style="height:164px;">
                    <canvas class="v2-hw-canvas" data-hw-canvas id="v2M3ShowcaseCanvas"></canvas>
                    <div class="v2-hw-placeholder">请用触控笔或鼠标在此试写一笔（防手掌误触 · 零AI消耗）</div>
                  </div>
                  <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;">
                    <button type="button" class="v2-btn v2-btn-sm" id="v2ScHwUndoBtn">撤销</button>
                    <button type="button" class="v2-btn v2-btn-sm" id="v2ScHwClearBtn">清空</button>
                    <button type="button" class="v2-btn v2-btn-primary v2-btn-sm" id="v2ScHwSimGradeBtn">模拟本地批改预览</button>
                    <button type="button" class="v2-btn v2-btn-sm" id="v2ScHwRestoreBtn">恢复示范批改实录</button>
                  </div>
                  ${localUi.showcaseTryFeedback ? `<div class="notice-box" style="margin-top:8px;">${esc(localUi.showcaseTryFeedback)}</div>` : ''}
                </div>
              ` : `
                <div class="v2-hw-demo-stage">
                  ${buildDemoHandwritingSvg(sc.handwritingDemo)}
                </div>
                <div class="notice-box warn" style="font-size:13.5px;">
                  ${esc(sc.handwritingDemo.summaryFeedback)}
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span style="font-size:13px;color:var(--text-muted);">零 AI 额度消耗即可体验平板防误触手写板</span>
                  <button type="button" class="v2-btn v2-btn-primary v2-btn-sm" id="v2ScTryWriteBtn">清空自己试写一笔</button>
                </div>
              `}
            </div>

            <!-- 右轨：线下打印讲义 + 3秒回填预览 -->
            <div class="v2-track-panel">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <strong style="font-size:15px;color:#166534;">右轨 · 打印讲义 + 3秒回填预览</strong>
                <span class="v2-badge green">${esc(sc.handoutPreview.badge)}</span>
              </div>

              <div class="v2-handout-preview">
                <div class="v2-handout-paper-sheet">
                  <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid #0F172A;padding-bottom:5px;margin-bottom:6px;">
                    <strong style="font-size:13.5px;">${esc(sc.handoutPreview.title)}</strong>
                    <span style="font-size:11.5px;color:#64748B;">A4 打印版缩略预览</span>
                  </div>
                  <ul style="margin:0;padding-left:18px;font-size:13px;color:var(--text-sub);line-height:1.55;">
                    ${(sc.handoutPreview.items || []).map(it => `<li>${esc(it)}</li>`).join('')}
                  </ul>
                  <div class="v2-handout-blank-area">
                    专属留白手写区（线下书写解题步骤，做完扫码或回电脑 3 秒勾选错题号）
                  </div>
                </div>
              </div>

              <div style="background:#F8FAFC;border:1px solid var(--border-main);border-radius:10px;padding:10px 12px;">
                <div style="font-size:13.5px;font-weight:700;margin-bottom:6px;">
                  默认全对、仅点选错题号（点击题号可实时联动下方 ④ 闭环结果）：
                </div>
                <div class="v2-matrix-grid" style="margin:6px 0 4px;">
                  ${matrixCellsHtml}
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- ④ 实时闭环去向提示框 -->
        <div class="v2-loop-flow-card">
          <strong style="font-size:16px;color:#166534;">本组练习反馈</strong>
          <div class="v2-loop-row">
            <span>本组 ${totalM} 题对 ${rightCount} 题（本次正确率 ${groupAcc}%）</span>
            <span>➔</span>
            <span><strong>灯色变化　</strong>该考点由 <span class="v2-badge red">红灯</span> 升级为 ${nextLightBadge}</span>
          </div>
          <div class="v2-loop-row">
            <span>${wrongItems.length
              ? wrongItems.map(w => `第 ${esc(w.no)} 题（${esc(w.wrongReason || w.nodeTitle)}）`).join('、')
              : '本组全部答对'}</span>
            <span>➔</span>
            <span><strong>复习安排　</strong>${wrongItems.length
              ? `已自动打上高优先级标签，加入 ${esc(sc.examTargetTitle)}！`
              : '已标记过关，待后续阶段检测抽查巩固！'}</span>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding-top:8px;border-top:1px solid rgba(22,163,74,0.22);">
            <span style="font-size:13.5px;color:#1E3A8A;font-weight:600;">
              登录后可解锁全科 2,006 考点真实手写 AI 批改与 Word 讲义无限导出
            </span>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="v2-btn v2-btn-sm" id="v2ScJumpLightsBtn">查看考点灯盘</button>
              <button type="button" class="v2-btn v2-btn-sm" id="v2ScJumpExamBtn">周测与诊断报告</button>
              ${isEmptyRealPreview
                ? `<button type="button" class="v2-btn v2-btn-primary v2-btn-sm" id="v2ScGoPlannerNowBtn">前往 ② 智能任务规划生成任务 →</button>`
                : `<button type="button" class="v2-btn v2-btn-primary v2-btn-sm" id="v2ScStartRealBtn">开启我的专属规划</button>`}
            </div>
          </div>
        </div>
      </section>
    `;

    containerEl.querySelectorAll('[data-m3-sc-key]').forEach(btn => {
      btn.addEventListener('click', () => {
        localUi.showcaseKey = btn.getAttribute('data-m3-sc-key');
        localUi.showcaseTryWriting = false;
        localUi.showcaseTryFeedback = '';
        renderDemoShowcaseCard(containerEl, store, { isEmptyRealPreview });
        window.MingshiV2App?.renderMath?.(containerEl);
      });
    });

    containerEl.querySelectorAll('[data-m3-sc-mother]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-m3-sc-mother');
        if (localUi.showcaseExpandedMothers.has(key)) localUi.showcaseExpandedMothers.delete(key);
        else localUi.showcaseExpandedMothers.add(key);
        renderDemoShowcaseCard(containerEl, store, { isEmptyRealPreview });
        window.MingshiV2App?.renderMath?.(containerEl);
      });
    });

    containerEl.querySelectorAll('[data-m3-sc-mq]').forEach(btn => {
      btn.addEventListener('click', () => {
        const qid = btn.getAttribute('data-m3-sc-mq');
        if (wrongSet.has(qid)) wrongSet.delete(qid);
        else wrongSet.add(qid);
        renderDemoShowcaseCard(containerEl, store, { isEmptyRealPreview });
        window.MingshiV2App?.renderMath?.(containerEl);
      });
    });

    containerEl.querySelector('#v2ScTryWriteBtn')?.addEventListener('click', () => {
      localUi.showcaseTryWriting = true;
      localUi.showcaseTryFeedback = '';
      renderDemoShowcaseCard(containerEl, store, { isEmptyRealPreview });
      window.MingshiV2App?.renderMath?.(containerEl);
    });

    const tryCanvas = containerEl.querySelector('#v2M3ShowcaseCanvas');
    if (tryCanvas && localUi.showcaseTryWriting) {
      localUi.showcaseHwController = window.MingshiHandwritingPad?.mount?.(tryCanvas, { lineWidth: 3 });
      containerEl.querySelector('#v2ScHwUndoBtn')?.addEventListener('click', () => localUi.showcaseHwController?.undo?.());
      containerEl.querySelector('#v2ScHwClearBtn')?.addEventListener('click', () => localUi.showcaseHwController?.clear?.());
      containerEl.querySelector('#v2ScHwRestoreBtn')?.addEventListener('click', () => {
        localUi.showcaseTryWriting = false;
        localUi.showcaseTryFeedback = '';
        renderDemoShowcaseCard(containerEl, store, { isEmptyRealPreview });
        window.MingshiV2App?.renderMath?.(containerEl);
      });
      containerEl.querySelector('#v2ScHwSimGradeBtn')?.addEventListener('click', () => {
        if (localUi.showcaseHwController?.isEmpty?.()) {
          window.MingshiV2App?.toast?.('请先用鼠标或触控笔在手写板上试写几笔', 'warn');
          return;
        }
        localUi.showcaseTryFeedback = '【零AI本地模拟批改】笔迹清晰！系统已识别作答轨迹；登录后可解锁全科 2,006 考点真实手写 AI 逐行批改。';
        renderDemoShowcaseCard(containerEl, store, { isEmptyRealPreview });
        window.MingshiV2App?.renderMath?.(containerEl);
      });
    }

    containerEl.querySelector('#v2ScJumpLightsBtn')?.addEventListener('click', () => store.setActiveModule('lights'));
    containerEl.querySelector('#v2ScJumpExamBtn')?.addEventListener('click', () => store.setActiveModule('exam'));
    containerEl.querySelector('#v2ScGoPlannerNowBtn')?.addEventListener('click', () => store.setActiveModule('planner'));
    containerEl.querySelector('#v2ScStartRealBtn')?.addEventListener('click', async event => {
      if (!await window.MrxuDialogs.confirmReset(event.currentTarget, 'plan')) return;
      store.exitDemoMode({ targetModule: 'planner', preserveStage: true, restoreReal: false });
      window.MingshiV2App?.toast?.('已清空演示数据，请开启您的专属学习规划', 'success');
    });
  }

  function render(rootEl, state, options = {}) {
    destroyPads();
    padRoot = rootEl;
    const store = window.MingshiV2Store;
    const scoped = Boolean(options.taskId);
    const focusDrill = scoped && options.initial;
    const rerender = () => {
      if (!scoped || rootEl.isConnected) render(rootEl, store.getState(), options);
    };
    store.captureSessionBaselineIfEmpty?.();
    const isDemo = Boolean(store.isDemoMode?.());
    const isCamp = state.activeScene === 'full_time';
    const legacy = !scoped && (!state.activeScene || state.activeScene === 'guest_landing');
    const bridge = store.getJuniorMathBridge?.();
    const tasks = (state.dailyTasks || []).filter(task => task.stage === state.stage && (!scoped || task.taskId === options.taskId) && (!bridge || bridge.nodeIds.includes(task.nodeId)));
    const ruminationLocked = Boolean(store.isRuminationRequiredNow?.());
    const completedCount = tasks.filter(t => t.status === 'completed').length;
    const pendingCount = tasks.length - completedCount;

    if (scoped && options.initial) {
      localUi.expandedTaskIds.add(options.taskId);
      options = { ...options, initial: false };
    } else if (tasks.length > 0 && localUi.expandedTaskIds.size === 0) {
      const firstPending = tasks.find(t => t.status !== 'completed') || tasks[0];
      if (firstPending) localUi.expandedTaskIds.add(firstPending.taskId);
    }

    // 按学科分组展示
    const groups = new Map();
    for (const t of tasks) {
      const gKey = t.subjectKey || 'other';
      if (!groups.has(gKey)) {
        groups.set(gKey, { subjectLabel: t.subjectLabel || store.getSubjectShortLabel(t.stage, gKey), items: [] });
      }
      groups.get(gKey).items.push(t);
    }

    let tasksBodyHtml = '';
    if (!tasks.length) {
      tasksBodyHtml = `
        <div class="v2-card" style="text-align:center;padding:34px 20px;">
          <h3 style="margin:0 0 8px;font-size:18px;">今日暂无靶向练习任务</h3>
          <p style="margin:0 0 16px;color:var(--text-sub);">${bridge ? '从关联知识灯盘选择考点开始练习。' : legacy ? '先从考点消灯盘加入考点，或从智能任务规划推送练习。' : '从灯盘加入考点，或从今日计划添加练习。'}</p>
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
            ${bridge ? '' : `<button type="button" class="v2-btn v2-btn-primary" id="m3GoPlannerBtn">${legacy ? '智能任务规划' : '打开今日计划'}</button>`}
            <button type="button" class="v2-btn" id="m3GoLightsBtn">查看灯盘</button>
            ${legacy && !isDemo ? `<button type="button" class="v2-btn" id="m3ToggleEmptyShowcaseBtn">${localUi.showEmptyRealShowcase ? '收起做题流程实录演示' : '展开做题流程实录演示'}</button>` : ''}
          </div>
        </div>
      `;
    } else {
      for (const [subjKey, group] of groups.entries()) {
        tasksBodyHtml += `
          <div style="margin-bottom:18px;">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;">
              <span class="v2-badge blue" style="font-size:13.5px;padding:4px 12px;">${esc(group.subjectLabel)}</span>
              <span style="font-size:13.5px;color:var(--text-muted);">共 ${group.items.length} 个考点任务</span>
            </div>
            ${group.items.map(task => {
              const info = store.getNodeLightInfo(task.nodeId);
              const isDone = task.status === 'completed';
              if (!isDone && !isDemo && !store.validTrainingQuestions(task.questions)) {
                return `<article class="v2-card">
                  <h3>${esc(task.nodeTitle)}</h3>
                  <p role="status">本机没有可用真题，示范题不计入成绩或灯色。</p>
                  <button type="button" class="v2-btn v2-btn-primary" data-m3-retry-questions="${esc(task.taskId)}">重试加载真题</button>
                </article>`;
              }
              const isOpen = localUi.expandedTaskIds.has(task.taskId);
              const isMatrixOpen = localUi.matrixOpenTaskIds.has(task.taskId);

              return `
                <article class="v2-card" style="border-left:5px solid ${isDone ? 'var(--light-green)' : 'var(--brand-primary)'};">
                  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;">
                    <div style="min-width:0;flex:1;">
                      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px;">
                        <span class="v2-badge ${esc(info.light === 'locked_gray' ? 'gray' : info.light)}">${esc(info.label)}</span>
                        ${isCamp && info.needTeacher ? `<span class="v2-badge red">待面授攻坚</span>` : ''}
                        <span class="v2-badge ${isDone ? 'green' : 'blue'}">${isDone ? task.result?.pendingCount?`学生自评 · 待复核 ${task.result.pendingCount} 题`:`已完成 · 正确率 ${Number(Number(task.result?.accuracy ?? 0).toFixed(2))}%` : `待执行 · ${(task.questions || []).length}题`}</span>
                        <span style="font-size:13px;color:var(--text-muted);">${esc(task.reason)}</span>
                      </div>
                      <h3 style="margin:0;font-size:17px;font-weight:800;">${esc(task.nodeTitle)}</h3>
                    </div>

                    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                      ${!scoped && isCamp && (info.light === 'red' || info.needTeacher) ? `
                        <button type="button" class="v2-btn v2-btn-sm v2-btn-danger" data-m3-call-teacher="${esc(task.nodeId)}">
                          ${info.needTeacher ? '已呼叫老师' : '呼叫老师讲解'}
                        </button>
                      ` : ''}
                      ${isDone ? `<span class="v2-badge blue">${task.sequence ? '已同步云端' : '已完成'}</span>` : `<div class="v2-seg-group" role="group" aria-label="执行方案切换">
                        <button type="button" class="v2-seg-btn ${task.mode !== 'print' ? 'active' : ''}" data-m3-mode="handwriting" data-m3-tid="${esc(task.taskId)}">线上手写</button>
                        <button type="button" class="v2-seg-btn ${task.mode === 'print' ? 'active' : ''}" data-m3-mode="print" data-m3-tid="${esc(task.taskId)}">打印回填</button>
                      </div>`}
                    </div>
                  </div>

                  <div style="margin-top:12px;">
                    ${isDone ? (task.questions || []).map((q, index) => `<details class="v2-question-card">
                      <summary>第 ${index + 1} 题 · ${task.grades?.find(g=>g.qId===q.qId)?.pending?'自评待复核':task.result?.wrongQIds?.includes(q.qId)?'待复习':'正确'} · 查看解析</summary>
                      <div class="v2-question-stem">${esc(q.stem)}</div>${juniorQuestionFigure(q)}${questionSolution(q)}
                    </details>`).join('') : task.mode === 'print' ? `
                      <div style="background:#F8FAFC;border:1px solid var(--border-main);border-radius:10px;padding:14px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                        <div style="font-size:14px;color:var(--text-sub);">
                          纸上作答后，在系统内勾选做错的题号。
                        </div>
                        <div style="display:flex;gap:8px;flex-wrap:wrap;">
                          <button type="button" class="v2-btn v2-btn-sm" data-m3-word="${esc(task.taskId)}">生成可打印讲义 (Word)</button>
                          <button type="button" class="v2-btn v2-btn-sm" data-m3-pdf="${esc(task.taskId)}">打印 / 存为 PDF</button>
                          <button type="button" class="v2-btn v2-btn-primary v2-btn-sm" data-m3-open-matrix="${esc(task.taskId)}">回填结果（3秒交卷）</button>
                        </div>
                      </div>
                      <div id="m3Matrix_${esc(task.taskId)}" class="${isMatrixOpen ? '' : 'hidden'}"></div>
                    ` : `
                      <div style="display:flex;justify-content:${legacy ? 'space-between' : 'flex-end'};align-items:center;margin-bottom:8px;">
                        ${legacy ? '<span style="font-size:13.5px;color:var(--text-muted);">选择题自动判分，主观题支持手写核验。</span>' : ''}
                        <button type="button" class="v2-btn v2-btn-sm" data-m3-toggle-open="${esc(task.taskId)}">${isOpen ? '收起题目 ▴' : '展开做题 ▾'}</button>
                      </div>
                      ${isOpen ? `
                        <div>
                          ${renderTaskQuestionsHtml(task, scoped)}
                          <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:10px;">
                            <button type="button" class="v2-btn v2-btn-primary" data-m3-submit-hw="${esc(task.taskId)}">
                              提交练习
                            </button>
                          </div>
                        </div>
                      ` : ''}
                    `}
                  </div>
                </article>
              `;
            }).join('')}
          </div>
        `;
      }
    }

    rootEl.innerHTML = `
      ${scoped ? '' : `<div class="v2-module-guide">
        <div>
          <h2 class="v2-guide-title">${legacy ? '③ 每日靶向执行' : '今日练习'}</h2>
          ${legacy ? '<p class="v2-guide-one-liner">线上手写或打印做题，完成后自动更新灯盘</p>' : ''}
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <span class="v2-badge blue">今日进度：${completedCount} / ${tasks.length}（待做 ${pendingCount}）</span>
          ${legacy ? '<button type="button" class="v2-btn v2-btn-sm" id="m3GenBattleReportBtn">生成今日学习效果战报</button>' : ''}
          ${completedCount > 0 ? `<button type="button" class="v2-btn v2-btn-sm" id="m3ClearDoneBtn">清理已完成</button>` : ''}
          ${isDemo && legacy ? `<button type="button" class="v2-btn v2-btn-sm" id="m3ExitDemoBtn">开启我的专属定级</button>` : ''}
          ${legacy ? '<button type="button" class="v2-btn v2-btn-primary v2-btn-sm" id="m3GoExamBtn">前往考评与试卷诊断</button>' : ''}
        </div>
      </div>`}
      ${ruminationLocked ? `
        <div class="notice-box warn" style="margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
          <span><strong>全脱产早读强制反刍未完成：</strong>请先完成昨日错题重做 + 挖空默写核验（约15分钟），完成后立即解锁今日新课讲义与训练任务。</span>
          <button type="button" class="v2-btn v2-btn-primary v2-btn-sm" id="m3OpenRuminationBtn">立即开始 15 分钟反刍核验 →</button>
        </div>
      ` : ''}
      ${isDemo && legacy ? `
        <div class="notice-box" style="margin-bottom:14px;">
          <strong>免登录试用提示：</strong>当前展示“350分 ➔ 520分”艺考冲刺演示任务，您可直接浏览下方【靶向执行全流程实录演示卡】或试用顶部待做任务（严格零 AI 消耗，绝不污染正式存档）。
        </div>
      ` : ''}
      <div data-training-retry></div>
      ${tasksBodyHtml}
      ${legacy && (isDemo || (!tasks.length && localUi.showEmptyRealShowcase)) ? '<div id="m3DemoShowcaseMount"></div>' : ''}
    `;

    store.mountTrainingRetry(rootEl.querySelector('[data-training-retry]'), rerender);
    rootEl.querySelector('#m3ToggleEmptyShowcaseBtn')?.addEventListener('click', () => {
      localUi.showEmptyRealShowcase = !localUi.showEmptyRealShowcase;
      rerender();
    });
    rootEl.querySelector('#m3ExitDemoBtn')?.addEventListener('click', async event => {
      if (!await window.MrxuDialogs.confirmReset(event.currentTarget, 'plan')) return;
      store.exitDemoMode({ targetModule: 'planner', preserveStage: true, restoreReal: false });
      window.MingshiV2App?.toast?.('已清空演示数据，请开启您的专属学习规划', 'success');
    });
    rootEl.querySelector('#m3GoPlannerBtn')?.addEventListener('click', () => store.setActiveModule('planner'));
    rootEl.querySelector('#m3GoLightsBtn')?.addEventListener('click', () => store.setActiveModule('lights'));
    rootEl.querySelector('#m3GoExamBtn')?.addEventListener('click', () => store.setActiveModule('exam'));
    rootEl.querySelector('#m3GoAcceptanceBtn')?.addEventListener('click', () => store.setActiveModule('acceptance'));
    rootEl.querySelector('#m3GenBattleReportBtn')?.addEventListener('click', () => store.setActiveModule('battle-report'));
    rootEl.querySelector('#m3OpenRuminationBtn')?.addEventListener('click', () => {
      window.MingshiV2Components?.RuminationGate?.checkAndPromptIfNeeded?.();
    });
    rootEl.querySelector('#m3ClearDoneBtn')?.addEventListener('click', async event => {
      const button = event.currentTarget;
      const completed = () => (store.getState().dailyTasks || []).filter(item => item.status === 'completed');
      const before = completed();
      if (!before.length) return;
      const allIds = rows => JSON.stringify(rows.map(item => [item.stage, item.taskId]));
      const keys = allIds(before);
      const owner = store.getState().studentId;
      const elsewhere = before.filter(item => item.stage !== state.stage).length;
      const detail = '将从今日任务列表移除所有学段共 ' + before.length + ' 项已完成任务' +
        (elsewhere ? '，其中 ' + elsewhere + ' 项属于其他学段' : '') + '。未完成任务保留，清理后无法从列表恢复。';
      if (!await window.MrxuDialogs.ask({ title: '清理已完成的任务？', detail, accept: '确认清理', destructive: true })) return;
      if (!button.isConnected || store.getState().studentId !== owner) return;
      if (allIds(completed()) !== keys) {
        window.MingshiV2App?.toast?.('已完成的任务发生变化，请重新核对。', 'info');
        return;
      }
      store.clearDailyCompleted();
    });

    if (scoped) {
      const task = tasks.find(candidate => candidate.taskId === options.taskId);
      rootEl.querySelectorAll('[data-m3-question-detail]').forEach(button => {
        button.addEventListener('click', () => window.CommandPalette?.openDetail({
          type: 'question', id: button.dataset.m3QuestionDetail,
          band: task?.stage === 'art_culture' ? 'art' : task?.stage,
          subject: task?.subjectKey, node: task?.nodeId
        }));
      });
    }

    rootEl.querySelectorAll('[data-m3-call-teacher]').forEach(btn => {
      btn.addEventListener('click', () => {
        const nid = btn.getAttribute('data-m3-call-teacher');
        const task = tasks.find(t => t.nodeId === nid);
        const relatedWrongIds = (state.wrongBank || []).filter(row => row.nodeId === nid && !row.resolved).map(row => row.qId);
        const currentWrongIds = (task?.questions || []).filter(question => {
          const answer = localUi.taskAnswers[task.taskId]?.[question.qId];
          return answer?.selfMark === 'wrong' || answer?.aiPassed === false;
        }).map(question => question.qId);
        window.MingshiV2Components?.CallTeacherModal?.open?.({
          nodeId: nid,
          nodeTitle: task?.nodeTitle || '',
          chapterTitle: task?.chapterTitle || '',
          subjectKey: task?.subjectKey || state.selectedSubject,
          wrongQIds: [...new Set([...relatedWrongIds, ...currentWrongIds])]
        });
      });
    });

    if (ruminationLocked && !document.getElementById('v2RuminationBackdrop')) {
      setTimeout(() => {
        window.MingshiV2Components?.RuminationGate?.checkAndPromptIfNeeded?.();
      }, 60);
    }

    rootEl.querySelectorAll('[data-m3-retry-questions]').forEach(button => {
      button.addEventListener('click', async () => {
        button.disabled = true;
        try {
          const task = await store.refreshDailyQuestions(button.dataset.m3RetryQuestions);
          if (task && rootEl.isConnected && store.getState().studentId === state.studentId) rerender();
        } finally {
          button.disabled = false;
        }
      });
    });

    // 切换方案A / 方案B
    rootEl.querySelectorAll('[data-m3-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        const tid = btn.getAttribute('data-m3-tid');
        const mode = btn.getAttribute('data-m3-mode');
        store.setDailyTaskMode(tid, mode);
        if (scoped) rerender();
      });
    });

    rootEl.querySelectorAll('[data-m3-toggle-open]').forEach(btn => {
      btn.addEventListener('click', () => {
        const tid = btn.getAttribute('data-m3-toggle-open');
        if (localUi.expandedTaskIds.has(tid)) localUi.expandedTaskIds.delete(tid);
        else localUi.expandedTaskIds.add(tid);
        rerender();
      });
    });

    // 挂载手写板
    rootEl.querySelectorAll('canvas[data-m3-canvas]').forEach(canvasEl => {
      const key = canvasEl.getAttribute('data-m3-canvas');
      const [tid, qid] = key.split('::');
      const answer = getTaskAnswerState(tid, qid);
      const ctrl = window.MingshiHandwritingPad?.mount?.(canvasEl, { lineWidth: 3, onChange() {
        answer.version = (answer.version || 0) + 1;
        delete answer.selfMark;
        delete answer.aiPassed;
        delete answer.aiFeedback;
        delete answer.aiRecognized;
        const box = canvasEl.closest('.v2-hw-box');
        box.querySelector('.notice-box')?.remove();
        for (const button of box.querySelectorAll('[data-m3-mark]')) button.classList.remove('v2-btn-success','v2-btn-danger');
      } });
      if (ctrl) {
        if (answer.strokes) ctrl.setStrokes(answer.strokes);
        localUi.hwControllers.set(key, ctrl);
      }
    });

    rootEl.querySelectorAll('[data-m3-hw-undo]').forEach(btn => {
      btn.addEventListener('click', () => localUi.hwControllers.get(btn.getAttribute('data-m3-hw-undo'))?.undo?.());
    });
    rootEl.querySelectorAll('[data-m3-hw-clear]').forEach(btn => {
      btn.addEventListener('click', () => localUi.hwControllers.get(btn.getAttribute('data-m3-hw-clear'))?.clear?.());
    });

    rootEl.querySelectorAll('[data-m3-fullscreen]').forEach(button => {
      const frame = button.closest('.v2-hw-box');
      if (!frame?.requestFullscreen) return;
      button.addEventListener('click', () => {
        const result = document.fullscreenElement === frame ? document.exitFullscreen() : frame.requestFullscreen();
        result.catch(() => window.MingshiV2App?.toast?.('未能切换全屏手写。', 'warn'));
      });
      frame.addEventListener('fullscreenchange', () => {
        button.textContent = document.fullscreenElement === frame ? '退出全屏' : '全屏手写';
        localUi.hwControllers.get(button.dataset.m3Fullscreen)?.resize?.();
      });
    });

    // 触发手写核验接口（演示模式严格走本地预置响应，零后端 AI 消耗）
    rootEl.querySelectorAll('[data-m3-hw-verify]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const key = btn.getAttribute('data-m3-hw-verify');
        const [tid, qid] = key.split('::');
        const task = tasks.find(t => t.taskId === tid);
        const q = task?.questions?.find(x => x.qId === qid);
        const ctrl = localUi.hwControllers.get(key);
        if (!q || !ctrl) return;
        if (ctrl.isEmpty()) {
          window.MingshiV2App?.toast?.('请先在手写区作答后再提交核验', 'warn');
          return;
        }
        const ans = getTaskAnswerState(tid, qid);
        if (isDemo) {
          ans.showAnswer = true;
          ans.aiPassed = null;
          ans.aiFeedback = '【演示本地预置反馈】已捕获手写笔迹！当前为访客演示模式（零AI额度消耗），请核对下方标准答案；登录后可解锁全科 2,006 考点真实手写 AI 逐行批改。';
          rerender();
          return;
        }
        btn.disabled = true;
        btn.textContent = '核验中...';
        const version = ans.version = (ans.version || 0) + 1;
        const img = ctrl.toDataURL({ mimeType: 'image/png' });
        const res = await window.MingshiV2Api.verifyHandwriting({
          taskType: 'practice_general',
          itemId: q.qId,
          stem: q.stem,
          expectedAnswer: `${q.answer}\n${q.analysis || ''}`,
          imageBase64: img,
          gradingMode: 'subjective'
        });
        btn.disabled = false;
        btn.textContent = '提交手写核验';
        if (ans.version !== version || !rootEl.isConnected || store.getState().studentId !== state.studentId) return;
        if (res.fallbackRequired) {
          ans.showAnswer = true;
          ans.aiFeedback = res.reason;
          ans.aiPassed = null;
        } else {
          ans.aiPassed = Boolean(res.passed);
          ans.aiRecognized = res.recognizedText || '';
          ans.aiFeedback = res.feedback || (res.passed ? '手写核验通过！' : '手写答案有误，请查看解析。');
          ans.selfMark = res.passed ? 'right' : 'wrong';
          if (q.deepStudy?.kind === 'math_9dim') ans.showAnswer = true;
        }
        rerender();
      });
    });

    rootEl.querySelectorAll('[data-m3-toggle-ans]').forEach(btn => {
      btn.addEventListener('click', () => {
        const [tid, qid] = btn.getAttribute('data-m3-toggle-ans').split('::');
        const ans = getTaskAnswerState(tid, qid);
        ans.showAnswer = !ans.showAnswer;
        rerender();
      });
    });

    rootEl.querySelectorAll('[data-m3-pick]').forEach(btn => {
      btn.addEventListener('click', () => {
        const [tid, qid] = btn.getAttribute('data-m3-pick').split('::');
        const val = btn.getAttribute('data-m3-val');
        const ans = getTaskAnswerState(tid, qid);
        const task = tasks.find(t => t.taskId === tid);
        const q = task?.questions?.find(x => x.qId === qid);
        if (q) {
          ans.version = (ans.version || 0) + 1;
          ans.picked = window.MingshiV2Modules.ModuleQbank.toggleChoice(q, ans.picked, val);
          ans.selfMark = ans.picked ? (choiceAnswer(ans.picked) === choiceAnswer(q.answer) ? 'right' : 'wrong') : undefined;
          ans.keyboardFeedback = '';
        }
        rerender();
      });
    });

    if (scoped) {
      const task = tasks[0];
      const currentQuestion = card => task?.questions?.[Number(card.dataset.dailyDrill)];
      const restoreFocus = index => rootEl.querySelector(`[data-daily-drill="${index}"]`)?.focus({ preventScroll: true });
      window.MingshiDrillShortcuts?.mount(rootEl, {
        cards: '[data-daily-drill]',
        submit(card) {
          const question = currentQuestion(card);
          if (!question || ruminationLocked || task.status === 'completed') return false;
          const answer = getTaskAnswerState(task.taskId, question.qId);
          const answered = value => Boolean(value.picked || value.selfMark || typeof value.aiPassed === 'boolean');
          answer.keyboardFeedback = answered(answer) ? (evaluateQuestionCorrect(question, answer) ? '本题正确' : '本题有误') : '请先完成本题作答。';
          if (answered(answer) && task.questions.every(item => answered(getTaskAnswerState(task.taskId, item.qId)))) {
            rootEl.querySelector('[data-m3-submit-hw]')?.click();
            restoreFocus(card.dataset.dailyDrill);
          } else card.querySelector('[data-daily-drill-grade]').textContent = answer.keyboardFeedback;
          return true;
        },
        explain(card) {
          const toggle = card.querySelector('[data-m3-toggle-ans]');
          if (!toggle) return false;
          toggle.click();
          restoreFocus(card.dataset.dailyDrill);
          return true;
        }
      });
      if (focusDrill) restoreFocus(0);
    }

    rootEl.querySelectorAll('[data-m3-mark]').forEach(btn => {
      btn.addEventListener('click', () => {
        const [tid, qid] = btn.getAttribute('data-m3-mark').split('::');
        const st = btn.getAttribute('data-m3-status');
        const ans = getTaskAnswerState(tid, qid);
        ans.version = (ans.version || 0) + 1;
        ans.selfMark = st;
        rerender();
      });
    });

    // 方案A 提交闭环
    rootEl.querySelectorAll('[data-m3-submit-hw]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const tid = btn.getAttribute('data-m3-submit-hw');
        const task = tasks.find(t => t.taskId === tid);
        if (!task || task.status === 'completed' || btn.disabled) return;
        btn.disabled = true;
        const results = (task.questions || []).map(q => {
          const ans = getTaskAnswerState(tid, q.qId);
          if (q.deepStudy?.kind === 'math_9dim') ans.showAnswer = true;
          return {
            ...q,
            nodeId: task.nodeId,
            nodeTitle: task.nodeTitle,
            ...(ans.picked && { picked:ans.picked }),
            isCorrect: evaluateQuestionCorrect(q, ans)
          };
        });
        const summary = await store.submitDailyTaskResult({
          taskId: tid,
          mode: 'handwriting',
          questionResults: results
        });
        if (summary) {
          const lightLabel = { gray: '灰灯', red: '红灯', yellow: '黄灯', green: '绿灯' };
          window.MingshiV2App?.toast?.(
            summary.pendingCount?'自评已保存，待教师复核。':`「${summary.nodeTitle}」正确率 ${Number(Number(summary.accuracy).toFixed(2))}%：${lightLabel[summary.prevLight]} ➔ ${lightLabel[summary.nextLight]}（${summary.wrongCount}道错题已入模块四）`,
            summary.nextLight === 'green' ? 'success' : 'warn'
          );
          if (scoped) options.onResult?.(summary);
        }
        if (rootEl.isConnected) rerender();
      });
    });

    // 方案B Word/PDF 导出 & 回填矩阵
    rootEl.querySelectorAll('[data-m3-word]').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (isDemo) {
          window.MingshiV2App?.toast?.('登录后可解锁全科 2,006 考点真实手写 AI 批改与 Word 讲义无限导出', 'info');
          return;
        }
        const tid = btn.getAttribute('data-m3-word');
        const task = tasks.find(t => t.taskId === tid);
        if (!task) return;
        if (task.nodeId?.startsWith('junior_math_pep_')) {
          btn.disabled = true;
          try {
            await window.MingshiV2Api.downloadSceneHandout({
              studentId: state.studentId, stage: 'junior', scene: state.activeScene, subjectKey: 'math', nodeIds: [task.nodeId]
            }, `${task.nodeTitle}_九维母题讲义.docx`);
          } catch (error) {
            window.MingshiV2App?.toast?.(error.message || '讲义导出失败。', 'warn');
          } finally {
            btn.disabled = false;
          }
          return;
        }
        await window.MingshiV2Api.exportPrintableWord({
          title: `靶向练习讲义 · ${task.nodeTitle}`,
          stage: state.stage,
          subjectKey: task.subjectKey,
          subtitle: `学科：${task.subjectLabel} ｜ 推荐理由：${task.reason}`,
          fileName: `靶向讲义_${task.nodeTitle}`,
          sections: [
            {
              heading: '一、靶向训练题组',
              items: (task.questions || []).map(q => `${q.stem}\n${(q.options || []).join('  ')}`)
            },
            {
              heading: '二、参考答案与解析',
              items: (task.questions || []).map(q => `答案：${q.answer} ｜ 解析：${q.analysis}`)
            }
          ]
        });
      });
    });

    rootEl.querySelectorAll('[data-m3-pdf]').forEach(btn => {
      btn.addEventListener('click', () => {
        const tid = btn.getAttribute('data-m3-pdf');
        const task = tasks.find(t => t.taskId === tid);
        if (!task) return;
        const bodyHtml = (task.questions || []).map((q, i) => `
          <div style="margin-bottom:16px;padding-bottom:12px;border-bottom:1px dashed #CBD5E1;">
            <div><strong>第 ${i + 1} 题（${esc(q.questionType)}）</strong></div>
            <div style="margin:6px 0;white-space:pre-wrap;">${esc(q.stem)}</div>
            ${juniorQuestionFigure(q)}
            ${(q.options || []).length ? `<div style="margin-top:4px;">${q.options.map(o => `<div>${esc(o)}</div>`).join('')}</div>` : '<div style="height:64px;"></div>'}
          </div>
        `).join('');
        window.MingshiV2Api.printHtmlDocument({
          title: `靶向练习讲义 · ${task.nodeTitle}`,
          subtitle: `${task.subjectLabel} ｜ 完成后请回系统 3 秒回填错题号`,
          htmlBody: bodyHtml
        });
      });
    });

    rootEl.querySelectorAll('[data-m3-open-matrix]').forEach(btn => {
      btn.addEventListener('click', () => {
        const tid = btn.getAttribute('data-m3-open-matrix');
        if (localUi.matrixOpenTaskIds.has(tid)) localUi.matrixOpenTaskIds.delete(tid);
        else localUi.matrixOpenTaskIds.add(tid);
        rerender();
      });
    });

    // 渲染已展开的 3 秒极速回填矩阵
    for (const tid of localUi.matrixOpenTaskIds) {
      const task = tasks.find(t => t.taskId === tid);
      const box = rootEl.querySelector(`#m3Matrix_${tid}`);
      if (!task || !box || task.status === 'completed') continue;
      window.MingshiV2Components.AnswerMatrix.mount(box, {
        questions: (task.questions || []).map((q, idx) => ({
          ...q,
          no: String(idx + 1),
          nodeId: task.nodeId,
          nodeTitle: task.nodeTitle
        })),
        submitLabel: '3秒确认回填 · 触发模块一变灯 & 归集错题 →',
        onSubmit: async ({ questionResults, checked }) => {
          localUi.matrixOpenTaskIds.delete(tid);
          const summary = await store.submitDailyTaskResult({
            taskId: tid,
            mode: 'print',
            checked,
            questionResults
          });
          if (summary) {
            const lightLabel = { gray: '灰灯', red: '红灯', yellow: '黄灯', green: '绿灯' };
            window.MingshiV2App?.toast?.(
              summary.pendingCount?'回填已保存，学生自评待教师复核。':`回填成功！「${summary.nodeTitle}」正确率 ${Number(Number(summary.accuracy).toFixed(2))}%：${lightLabel[summary.prevLight]} ➔ ${lightLabel[summary.nextLight]}`,
              summary.nextLight === 'green' ? 'success' : 'warn'
            );
            if (scoped) options.onResult?.(summary);
          }
          if (rootEl.isConnected) rerender();
          return !!summary;
        }
      });
    }

    if (legacy && (isDemo || (!tasks.length && localUi.showEmptyRealShowcase))) {
      renderDemoShowcaseCard(rootEl.querySelector('#m3DemoShowcaseMount'), store, { isEmptyRealPreview: !isDemo });
    }

    window.MingshiV2App?.renderMath?.(rootEl);
  }

  window.MingshiV2Modules = window.MingshiV2Modules || {};
  window.MingshiV2Modules.Module3Daily = { render, unmount(root) {
    if (padRoot !== root) return;
    destroyPads();
    padRoot = null;
  } };
})();
