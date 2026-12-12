// 考点消灯｜自主提分规划与学习效果检测系统 (mrxu.uk) · 《面授攻坚讲义》课后变灯验收模块 (/#acceptance)
(() => {
  'use strict';

  const esc = s => window.MingshiV2Api?.escapeHtml?.(s) ?? String(s ?? '');
  const statusLabel = status => ({ effective_delivery:'全部考点达标', partial_delivery:'部分达标，待复盘',
    second_review:'待二次复盘' }[status] || '待核验');

  const localUi = {
    loading: false,
    loaded: false,
    account: '',
    dispatches: [],
    waiting: [],
    myRequests: [],
    selectedDispatch: null,
    mode: 'handwriting', // handwriting | print
    answers: {},         // qId -> { picked, selfMark }
    hwControllers: new Map(),
    lastOutcome: null
  };

  function destroyPads() {
    for (const c of localUi.hwControllers.values()) {
      c?.destroy?.();
    }
    localUi.hwControllers.clear();
  }

  async function loadData(rootEl, state) {
    const account = localUi.account;
    localUi.loading = true;
    try {
      const res = await window.MingshiV2Api.fetchMyHelpAndDispatches(state.studentId || 'stu_v2_local');
      if (localUi.account !== account || window.MingshiV2Store.getState().studentId !== state.studentId) return;
      localUi.waiting = (res?.dispatches || []).filter(item => item.status === 'awaiting_lecture');
      localUi.dispatches = (res?.dispatches || []).filter(item => item.status !== 'awaiting_lecture');
      localUi.myRequests = res?.requests || [];

      const preferred = state.activeDispatchId || localUi.selectedDispatch?.dispatchId;
      const targetId = localUi.dispatches.find(item => item.dispatchId === preferred)?.dispatchId || localUi.dispatches[0]?.dispatchId || '';
      if (!targetId) localUi.selectedDispatch = null;
      if (targetId) {
        const dRes = await window.MingshiV2Api.fetchDispatchHandout(targetId).catch(() => null);
        if (localUi.account !== account || window.MingshiV2Store.getState().studentId !== state.studentId) return;
        if (dRes?.dispatch) localUi.selectedDispatch = dRes.dispatch;
      }
      localUi.loaded = true;
      window.MingshiV2Store?.syncMyHelpRequests?.(localUi.myRequests);
    } catch (error) {
      if (localUi.account === account) window.MingshiV2App?.toast?.(error.message || '暂时无法读取验收讲义。', 'warn');
    } finally {
      if (localUi.account === account) {
        localUi.loading = false;
        if (rootEl.isConnected) renderContent(rootEl, window.MingshiV2Store.getState());
      }
    }
  }

  function evaluateQuestion(q, ans, gradeAnswerSmart) {
    if (ans.selfMark === 'right') return true;
    if (ans.selfMark === 'wrong') return false;
    if (Array.isArray(q.options) && q.options.length > 0 && ans.picked) {
      return gradeAnswerSmart(ans.picked, q.answer, { choice: true }).correct;
    }
    return false;
  }

  function renderContent(rootEl, state) {
    destroyPads();
    const store = window.MingshiV2Store;
    const d = localUi.selectedDispatch;
    const dispatches = localUi.dispatches || [];

    const dispListHtml = dispatches.length ? dispatches.map(item => `
      <button type="button"
              class="v2-tab-pill ${d?.dispatchId === item.dispatchId ? 'active' : ''}"
              data-acc-disp="${esc(item.dispatchId)}">
        ${esc(item.subjectLabel)} · ${esc(item.title)}
        ${item.myAcceptance ? '（' + statusLabel(item.myAcceptance.deliveryStatus) + '）' : ''}
      </button>
    `).join('') : '<span style="font-size:13.5px;color:var(--text-muted);">暂无可验收考点。授课老师确认面授完成后，验收题会在这里出现。</span>';

    let detailHtml = '';
    if (d && Array.isArray(d.units) && d.units.length) {
      const unitsHtml = d.units.map((u, uIdx) => {
        const accQs = Array.isArray(u.acceptanceQuestions) ? u.acceptanceQuestions : [];
        return `
          <div class="v2-card" style="border-left:5px solid var(--brand-primary);margin-bottom:14px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
              <div>
                <span class="v2-badge blue">验收考点 ${uIdx + 1} · ${esc(u.subjectLabel || d.subjectLabel)}</span>
                <h4 style="margin:6px 0 2px;font-size:16.5px;font-weight:800;">${esc(u.nodeTitle)}</h4>
              </div>
              <span class="v2-badge red">共 ${accQs.length} 道同源变式验收题 · ≥80% 自动变灯</span>
            </div>

            ${localUi.mode === 'print' ? `
              <div style="display:flex;flex-direction:column;gap:8px;">
                ${accQs.map((q, qIdx) => {
                  const ans = localUi.answers[q.qId] || {};
                  const isWrong = ans.selfMark === 'wrong';
                  const unchecked = !ans.selfMark;
                  return `
                    <div style="padding:10px 12px;border:1px solid ${unchecked ? 'var(--border-main)' : isWrong ? 'var(--light-red-border)' : 'var(--light-green-border)'};background:${unchecked ? 'transparent' : isWrong ? 'var(--light-red-bg)' : 'var(--light-green-bg)'};border-radius:10px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                      <div style="flex:1;min-width:220px;font-size:14px;">
                        <strong>验收第 ${qIdx + 1} 题：</strong>${esc(q.stem)}
                        <div style="font-size:12.5px;color:var(--text-sub);margin-top:4px;">参考答案：${esc(q.answer)} ${unchecked ? ' · 未核对' : ''}</div>
                      </div>
                      <div style="display:flex;gap:6px;">
                        <button type="button" class="v2-btn v2-btn-sm ${ans.selfMark === 'right' ? 'v2-btn-success' : ''}" data-acc-mark="${esc(q.qId)}" data-acc-st="right">做对</button>
                        <button type="button" class="v2-btn v2-btn-sm ${isWrong ? 'v2-btn-danger' : ''}" data-acc-mark="${esc(q.qId)}" data-acc-st="wrong">做错</button>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            ` : `
              <div>
                ${accQs.map((q, qIdx) => {
                  const ans = localUi.answers[q.qId] || {};
                  const hasOpts = Array.isArray(q.options) && q.options.length > 0;
                  return `
                    <div class="v2-question-card" style="margin-bottom:10px;">
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                        <span class="v2-badge blue">验收第 ${qIdx + 1} 题 · ${esc(q.questionType || '同源变式')}</span>
                        <button type="button" class="v2-btn v2-btn-sm" data-acc-toggle-ans="${esc(q.qId)}">${ans.showAns ? '隐藏答案' : '核对参考答案'}</button>
                      </div>
                      <div class="v2-question-stem">${esc(q.stem)}</div>
                      ${hasOpts ? `
                        <div class="v2-options-list">
                          ${q.options.map(opt => {
                            const letter = opt.trim().slice(0, 1);
                            return `<button type="button" class="v2-option-btn ${ans.picked?.includes(letter) ? 'selected' : ''}" data-acc-pick="${esc(q.qId)}" data-acc-val="${esc(letter)}">${esc(opt)}</button>`;
                          }).join('')}
                        </div>
                      ` : `
                        <div class="v2-hw-box">
                          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;flex-wrap:wrap;gap:6px;">
                            <span style="font-size:13px;font-weight:700;color:var(--text-sub);">平板手写验收作答区</span>
                            <div style="display:flex;gap:6px;">
                              <button type="button" class="v2-btn v2-btn-sm" data-acc-undo="${esc(q.qId)}">撤销</button>
                              <button type="button" class="v2-btn v2-btn-sm" data-acc-clear="${esc(q.qId)}">清空</button>
                            </div>
                          </div>
                          <div class="v2-hw-canvas-wrap" data-hw-wrap data-hw-empty="1">
                            <canvas class="v2-hw-canvas" data-hw-canvas data-acc-canvas="${esc(q.qId)}"></canvas>
                            <div class="v2-hw-placeholder">请在此手写推导验收答案</div>
                          </div>
                        </div>
                      `}
                      <div style="margin-top:8px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                        <span style="font-size:13px;color:var(--text-sub);">核对判定：</span>
                        <button type="button" class="v2-btn v2-btn-sm ${ans.selfMark === 'right' ? 'v2-btn-success' : ''}" data-acc-mark="${esc(q.qId)}" data-acc-st="right">我做对了</button>
                        <button type="button" class="v2-btn v2-btn-sm ${ans.selfMark === 'wrong' ? 'v2-btn-danger' : ''}" data-acc-mark="${esc(q.qId)}" data-acc-st="wrong">仍需复盘</button>
                      </div>
                      ${ans.showAns ? `
                        <div class="notice-box" style="margin-top:8px;">
                          <div><strong>参考答案：</strong>${esc(q.answer)}</div>
                          <div style="margin-top:4px;">${esc(q.analysis || '')}</div>
                        </div>
                      ` : ''}
                    </div>
                  `;
                }).join('')}
              </div>
            `}
          </div>
        `;
      }).join('');

      detailHtml = `
        <section class="v2-card">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:14px;">
            <div>
              <span class="v2-badge blue">授课老师：${esc(d.teacherName || '授课老师')} · 课后变灯验收</span>
              <h3 style="margin:6px 0 4px;font-size:18px;font-weight:800;">${esc(d.title)}</h3>
              <p style="margin:0;font-size:13.5px;color:var(--text-sub);">
                每个考点单独验收。达到 80% 清除该考点的呼叫标记，达到 90% 亮绿灯。所有考点均达标才计入整节有效交付，未达标考点进入二次复盘。
              </p>
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <div class="v2-seg-group">
                <button type="button" class="v2-seg-btn ${localUi.mode === 'handwriting' ? 'active' : ''}" data-acc-mode="handwriting">平板手写验收</button>
                <button type="button" class="v2-seg-btn ${localUi.mode === 'print' ? 'active' : ''}" data-acc-mode="print">打印极速回填</button>
              </div>
              <button type="button" class="v2-btn v2-btn-sm" id="accDownloadDocxBtn">下载讲义 (.docx)</button>
            </div>
          </div>

          ${unitsHtml}

          <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:14px;">
            <button type="button" class="v2-btn v2-btn-primary" id="accSubmitBtn" ${localUi.lastOutcome ? 'disabled' : ''}>${localUi.lastOutcome ? '本轮已提交' : '提交课后变灯验收并同步后台 →'}</button>
          </div>
        </section>
      `;
    }

    const outcomeHtml = localUi.lastOutcome ? `
      <section class="v2-card" style="border:2px solid ${localUi.lastOutcome.deliveryStatus === 'effective_delivery' ? 'var(--light-green)' : 'var(--light-red)'};background:${localUi.lastOutcome.deliveryStatus === 'effective_delivery' ? 'var(--light-green-bg)' : 'var(--light-red-bg)'};">
        <h3 style="margin:0 0 8px;font-size:18px;font-weight:800;">
          ${statusLabel(localUi.lastOutcome.deliveryStatus)}
        </h3>
        <p style="margin:0 0 12px;font-size:14.5px;font-weight:700;">
          综合验收正确率：<strong>${Number(Number(localUi.lastOutcome.overallAccuracy).toFixed(2))}%</strong> ｜ ${esc(localUi.lastOutcome.deliveryLabel)}
        </p>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${(localUi.lastOutcome.nodeOutcomes || []).map(oc => `
            <div style="background:#FFFFFF;border:1px solid var(--border-main);border-radius:8px;padding:10px 12px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
              <strong>${esc(oc.nodeTitle)}</strong>
              <div>
                <span class="v2-badge ${oc.passed ? (oc.nextLight === 'green' ? 'green' : 'yellow') : 'red'}">
                  正确 ${oc.correct}/${oc.total} (${Number(Number(oc.accuracy).toFixed(2))}%) · ${esc(oc.deliveryLabel)}
                </span>
              </div>
            </div>
          `).join('')}
        </div>
        <div style="display:flex;gap:10px;margin-top:14px;flex-wrap:wrap;">
          <button type="button" class="v2-btn v2-btn-sm" id="accGoLightsBtn">查看 ① 考点消灯盘</button>
          <button type="button" class="v2-btn v2-btn-primary v2-btn-sm" id="accGoBattleBtn">生成本次学习效果战报 →</button>
        </div>
      </section>
    ` : '';

    rootEl.innerHTML = `
      <div class="v2-module-guide">
        <div>
          <h2 class="v2-guide-title">《面授攻坚讲义》课后变灯验收</h2>
          <p class="v2-guide-one-liner">完成每考点 2 道同源变式验收题（≥80% 自动转黄/绿灯，&lt;80% 归入待二次复盘）</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="v2-btn v2-btn-sm" id="accRefreshBtn">↻ 刷新讲义列表</button>
          <button type="button" class="v2-btn v2-btn-sm" id="accBackDailyBtn">返回 ③ 今日任务与讲义</button>
        </div>
      </div>

      ${outcomeHtml}

      <section class="v2-card">
        <div style="font-size:14px;font-weight:700;margin-bottom:8px;">选择已完成面授的攻坚讲义</div>
        <div class="v2-tab-pills">${dispListHtml}</div>
        ${localUi.waiting.length ? `<p>待老师确认面授 ${localUi.waiting.length} 份：${localUi.waiting.map(item => esc(item.title)).join('、')}</p>` : ''}
      </section>

      ${localUi.loading ? '<div class="v2-card">正在加载面授攻坚讲义与验收题...</div>' : detailHtml}
    `;

    rootEl.querySelector('#accRefreshBtn')?.addEventListener('click', () => loadData(rootEl, state));
    rootEl.querySelector('#accBackDailyBtn')?.addEventListener('click', () => store.setActiveModule('daily'));
    rootEl.querySelector('#accGoLightsBtn')?.addEventListener('click', () => store.setActiveModule('lights'));
    rootEl.querySelector('#accGoBattleBtn')?.addEventListener('click', () => store.setActiveModule('battle-report'));

    rootEl.querySelectorAll('[data-acc-disp]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-acc-disp');
        const res = await window.MingshiV2Api.fetchDispatchHandout(id).catch(() => null);
        if (res?.dispatch && store.getState().studentId === state.studentId && !store.getState().scenePreview) {
          localUi.selectedDispatch = res.dispatch;
          localUi.answers = {};
          localUi.lastOutcome = null;
          renderContent(rootEl, store.getState());
        }
      });
    });

    rootEl.querySelectorAll('[data-acc-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        localUi.mode = btn.getAttribute('data-acc-mode');
        renderContent(rootEl, store.getState());
      });
    });

    rootEl.querySelector('#accDownloadDocxBtn')?.addEventListener('click', async () => {
      if (!d?.dispatchId) return;
      try {
        await window.MingshiV2Api.downloadDispatchDocx(d.dispatchId, `${d.subjectLabel || '学科'}_面授攻坚讲义.docx`);
      } catch (error) {
        window.MingshiV2App?.toast?.(error.message || '讲义下载失败，请重试。', 'warn');
      }
    });

    rootEl.querySelectorAll('canvas[data-acc-canvas]').forEach(canvasEl => {
      const qid = canvasEl.getAttribute('data-acc-canvas');
      const ctrl = window.MingshiHandwritingPad?.mount?.(canvasEl, { lineWidth: 3 });
      if (ctrl) localUi.hwControllers.set(qid, ctrl);
    });
    rootEl.querySelectorAll('[data-acc-undo]').forEach(btn => {
      btn.addEventListener('click', () => localUi.hwControllers.get(btn.getAttribute('data-acc-undo'))?.undo?.());
    });
    rootEl.querySelectorAll('[data-acc-clear]').forEach(btn => {
      btn.addEventListener('click', () => localUi.hwControllers.get(btn.getAttribute('data-acc-clear'))?.clear?.());
    });
    rootEl.querySelectorAll('[data-acc-toggle-ans]').forEach(btn => {
      btn.addEventListener('click', () => {
        const qid = btn.getAttribute('data-acc-toggle-ans');
        localUi.answers[qid] = { ...(localUi.answers[qid] || {}), showAns: !localUi.answers[qid]?.showAns };
        renderContent(rootEl, store.getState());
      });
    });
    rootEl.querySelectorAll('[data-acc-pick]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const qid = btn.getAttribute('data-acc-pick');
        const val = btn.getAttribute('data-acc-val');
        const q = d?.units?.flatMap(u => u.acceptanceQuestions || []).find(x => x.qId === qid);
        if (!q) return;
        let gradeAnswerSmart;
        try { ({ gradeAnswerSmart } = await import('/public/shared/grade-answer-smart.mjs')); }
        catch { return window.MingshiV2App?.toast?.('判分暂时无法加载，请重试。', 'warn'); }
        if (localUi.selectedDispatch !== d || !btn.isConnected) return;
        const picked = window.MingshiV2Modules.ModuleQbank.toggleChoice(q, localUi.answers[qid]?.picked || '', val);
        const isOk = evaluateQuestion(q, { picked }, gradeAnswerSmart);
        localUi.answers[qid] = { ...(localUi.answers[qid] || {}), picked, selfMark: picked ? (isOk ? 'right' : 'wrong') : null };
        for (const sibling of btn.parentElement.querySelectorAll('[data-acc-val]')) {
          sibling.classList.toggle('selected', picked.includes(sibling.dataset.accVal));
          sibling.setAttribute('aria-pressed', String(picked.includes(sibling.dataset.accVal)));
        }
      });
    });
    rootEl.querySelectorAll('[data-acc-mark]').forEach(btn => {
      btn.addEventListener('click', () => {
        const qid = btn.getAttribute('data-acc-mark');
        const st = btn.getAttribute('data-acc-st');
        localUi.answers[qid] = { ...(localUi.answers[qid] || {}), selfMark: st };
        renderContent(rootEl, store.getState());
      });
    });

    rootEl.querySelector('#accSubmitBtn')?.addEventListener('click', async ev => {
      if (!d?.dispatchId) return;
      const btn = ev.currentTarget;
      btn.disabled = true;
      btn.textContent = '正在核验并同步变灯...';
      try {
        const { gradeAnswerSmart } = await import('/public/shared/grade-answer-smart.mjs');
        const allQs = (d.units || []).flatMap(u => u.acceptanceQuestions || []);
        if (!allQs.length || allQs.some(q => !localUi.answers[q.qId]?.selfMark)) throw new Error('请逐题作答或核对后再提交。');
        const payloadAnswers = allQs.map(q => ({
          qId: q.qId,
          isCorrect: evaluateQuestion(q, localUi.answers[q.qId] || {}, gradeAnswerSmart)
        }));
        const res = await window.MingshiV2Api.submitDispatchAcceptance({
          dispatchId: d.dispatchId, roundId: d.roundId || 'initial', submissionId: 'final',
          studentId: state.studentId || 'stu_v2_local',
          studentName: state.studentAlias || '学员',
          mode: localUi.mode,
          answers: payloadAnswers
        });
        if (store.getState().studentId !== state.studentId) return;
        localUi.lastOutcome = res;
        const entry = localUi.dispatches.find(row => row.dispatchId === res.dispatchId);
        if (entry) entry.myAcceptance = { deliveryStatus:res.deliveryStatus, overallAccuracy:res.overallAccuracy };
        if (!res.replayed) store.applyAcceptanceOutcomes?.(res.nodeOutcomes || []);
        window.MingshiV2App?.toast?.(res.deliveryLabel || '课后验收已提交', res.deliveryStatus === 'effective_delivery' ? 'success' : 'warn');
        renderContent(rootEl, store.getState());
      } catch (error) {
        window.MingshiV2App?.toast?.(error.message || '验收未保存，请重试。', 'warn');
      } finally {
        btn.disabled = false;
        btn.textContent = '提交课后变灯验收';
      }
    });

    window.MingshiV2App?.renderMath?.(rootEl);
  }

  function render(rootEl, state) {
    if (state.scenePreview) {
      rootEl.innerHTML = '<section class="v2-card"><h2>课后变灯验收</h2><p>正式学员完成面授后，在这里领取每个考点的两道验收题。</p></section>';
      return;
    }
    if (localUi.account !== state.studentId) {
      destroyPads();
      Object.assign(localUi, { account: state.studentId, loaded: false, loading: false, dispatches: [], waiting: [], myRequests: [],
        selectedDispatch: null, mode: 'handwriting', answers: {}, lastOutcome: null });
    }
    renderContent(rootEl, state);
    if (!localUi.loaded && !localUi.loading) {
      loadData(rootEl, state);
    }
  }

  window.MingshiV2Modules = window.MingshiV2Modules || {};
  window.MingshiV2Modules.ModuleAcceptance = { render, loadData };
})();
