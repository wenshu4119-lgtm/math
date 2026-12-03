// 考点消灯学习平台 (mrxu.uk) · 公共组件：“默认全对、仅点选错题号” 3 秒极速答题卡矩阵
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
                  class="v2-matrix-cell ${isWrong ? 'is-wrong' : ''}"
                  data-matrix-qid="${esc(key)}"
                  title="${esc(nodeName ? `考点：${nodeName}` : `第 ${noLabel} 题`)}">
            <div>第 ${esc(noLabel)} 题</div>
            <small>${isWrong ? '❌ 错题/不会' : '✅ 做对'}</small>
          </button>
        `;
      }).join('');

      containerEl.innerHTML = `
        <div class="v2-matrix-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <div>
              <strong style="font-size:15.5px;color:var(--text-main);">${esc(opts.title || '⚡ 3秒极速回填答题卡（默认全对，仅点选错题号）')}</strong>
              <div style="font-size:13.5px;color:var(--text-sub);margin-top:2px;">
                共 <strong>${total}</strong> 题 · 做对 <strong style="color:var(--light-green);">${correctCount}</strong> 题 · 错题 <strong style="color:var(--light-red);">${wrongCount}</strong> 题 · 本次正确率 <strong>${accuracy}%</strong>
              </div>
            </div>
            <button type="button" class="v2-btn v2-btn-sm" data-matrix-reset="1">全部重置为全对</button>
          </div>
          <div class="v2-matrix-grid">${cellsHtml}</div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <span style="font-size:13px;color:var(--text-muted);">提示：点击绿色题号即可标记为红色错题，再次点击可取消。</span>
            <button type="button" class="v2-btn v2-btn-primary" data-matrix-submit="1" ${total === 0 ? 'disabled' : ''}>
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
          render();
        });
      });

      containerEl.querySelector('[data-matrix-reset]')?.addEventListener('click', () => {
        wrongSet.clear();
        render();
      });

      containerEl.querySelector('[data-matrix-submit]')?.addEventListener('click', () => {
        const questionResults = questions.map((q, idx) => {
          const key = q.qId || `q_${idx + 1}`;
          const isCorrect = !wrongSet.has(key);
          return {
            qId: key,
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
        opts.onSubmit?.({
          questionResults,
          wrongIds: Array.from(wrongSet),
          correctCount: questionResults.filter(x => x.isCorrect).length,
          accuracy: questionResults.length
            ? Math.round((questionResults.filter(x => x.isCorrect).length / questionResults.length) * 100)
            : 100
        });
      });
    }

    render();
  }

  window.MingshiV2Components = window.MingshiV2Components || {};
  window.MingshiV2Components.AnswerMatrix = { mount: mountAnswerMatrix };
})();
