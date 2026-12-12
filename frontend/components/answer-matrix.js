// 纸卷回填：勾出错题，并明确核对其余题目才可送出。
(() => {
  'use strict';

  const esc = s => window.MingshiV2Api?.escapeHtml?.(s) ?? String(s ?? '');

  /**
   * @param {HTMLElement} containerEl
   * @param {Object} opts
   * @param {Array} opts.questions - [{ qId, no?, manualNodeId, manualNodeTitle, nodeId, nodeTitle, stem, options, answer, analysis, questionType }]
   * @param {string} [opts.title]
   * @param {string} [opts.submitLabel]
   * @param {Function} opts.onSubmit - ({ questionResults, wrongIds, correctCount, accuracy }) => void
   */
  function mountAnswerMatrix(containerEl, opts = {}) {
    if (!containerEl) return;
    const questions = Array.isArray(opts.questions) ? opts.questions : [];
    const wrongSet = new Set(Array.isArray(opts.initialWrongIds) ? opts.initialWrongIds : []);
    let checked = false;
    let submitting = false;

    function render() {
      const total = questions.length;
      const wrongCount = wrongSet.size;
      const correctCount = Math.max(0, total - wrongCount);
      const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 100;

      const cellsHtml = questions.map((q, idx) => {
        const key = q.qId || `q_${idx + 1}`;
        const noLabel = q.no || String(idx + 1);
        const isWrong = wrongSet.has(key);
        const nodeName = q.manualNodeTitle || q.nodeTitle || '';
        return `
          <button type="button"
                  class="v2-matrix-cell ${isWrong ? 'is-wrong' : checked ? '' : 'is-unchecked'}"
                  aria-pressed="${isWrong}"
                  data-matrix-qid="${esc(key)}"
                  title="${esc(nodeName ? `考点：${nodeName}` : `第 ${noLabel} 题`)}">
            <div>第 ${esc(noLabel)} 题</div>
            <small>${isWrong ? '错题/不会' : checked ? '做对' : '未核对'}</small>
          </button>
        `;
      }).join('');

      containerEl.innerHTML = `
        <div class="v2-matrix-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <div>
              <strong style="font-size:15.5px;color:var(--text-main);">${esc(opts.title || '纸卷回填答题卡')}</strong>
              <div style="font-size:13.5px;color:var(--text-sub);margin-top:2px;">
                共 ${total} 题 · 错题 ${wrongCount} 题 · ${checked ? `做对 ${correctCount} 题 · 正确率 ${accuracy}%` : `未核对 ${correctCount} 题`}
              </div>
            </div>
            <button type="button" class="v2-btn v2-btn-sm" data-matrix-reset="1">重置为未核对</button>
          </div>
          <div class="v2-matrix-grid">${cellsHtml}</div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <label><input type="checkbox" data-matrix-checked ${checked ? 'checked' : ''}>
              我已逐题核对，已点选全部错题，其余题目均正确</label>
            <button type="button" class="v2-btn v2-btn-primary" data-matrix-submit="1" ${!total || !checked || submitting ? 'disabled' : ''}>
              ${esc(opts.submitLabel || '确认提交并更新考点灯盘 →')}
            </button>
          </div>
        </div>
      `;

      containerEl.querySelectorAll('[data-matrix-qid]').forEach(btn => {
        btn.addEventListener('click', () => {
          const qid = btn.getAttribute('data-matrix-qid');
          if (wrongSet.has(qid)) wrongSet.delete(qid);
          else wrongSet.add(qid);
          checked = false;
          opts.onChange?.([...wrongSet]);
          render();
        });
      });

      containerEl.querySelector('[data-matrix-reset]')?.addEventListener('click', () => {
        wrongSet.clear();
        checked = false;
        opts.onChange?.([]);
        render();
      });

      containerEl.querySelector('[data-matrix-checked]').addEventListener('change', event => {
        checked = event.currentTarget.checked;
        render();
      });
      containerEl.querySelector('[data-matrix-submit]')?.addEventListener('click', async event => {
        if (submitting || !checked || !questions.length) return;
        submitting = true;
        containerEl.querySelectorAll('input,button').forEach(button => { button.disabled = true; });
        const questionResults = questions.map((q, idx) => {
          const key = q.qId || `q_${idx + 1}`;
          const isCorrect = !wrongSet.has(key);
          return {
            qId: key,
            isFallback: Boolean(q.isFallback || q.needsBankReplenish || q.sourceType === 'template_supplement'),
            no: q.no || String(idx + 1),
            nodeId: q.manualNodeId || q.nodeId,
            nodeTitle: q.manualNodeTitle || q.nodeTitle || '',
            subjectKey: q.subjectKey || q.subject,
            questionType: q.questionType || q.qtype || '综合',
            stem: q.stem || q.evidence || `第 ${q.no || idx + 1} 题`,
            options: Array.isArray(q.options) ? q.options : [],
            answer: q.answer || '略',
            analysis: q.analysis || '',
            ...(q.deepStudy?.kind === 'math_9dim' ? { deepStudy: q.deepStudy } : {}),
            isCorrect
          };
        });
        try {
          const saved = await opts.onSubmit?.({
          checked,
          questionResults,
          wrongIds: Array.from(wrongSet),
          correctCount: questionResults.filter(x => x.isCorrect).length,
          accuracy: questionResults.length
            ? Math.round((questionResults.filter(x => x.isCorrect).length / questionResults.length) * 100)
            : 100
          });
          if (saved === false) {
            submitting = checked = false;
            if (containerEl.isConnected) render();
          }
        } catch (error) {
          submitting = checked = false;
          if (containerEl.isConnected) render();
          window.MingshiV2App?.toast?.(error.message || '提交失败，请重试。', 'warn');
        }
      });
    }

    render();
  }

  window.MingshiV2Components = window.MingshiV2Components || {};
  window.MingshiV2Components.AnswerMatrix = { mount: mountAnswerMatrix };
})();
