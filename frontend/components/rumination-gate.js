(() => {
  'use strict';

  const esc = value => window.MingshiV2Api.escapeHtml(value);
  let opening = false;

  function targetItems(data) {
    const wrong = (data.wrongQuestions || []).slice(0, 3).map(question => {
      const choice = Array.isArray(question.options) && question.options.length;
      const key = choice && String(question.answer || '').normalize('NFKC').trim()
        .match(/^(?:(?:参考)?答案\s*[:：]\s*)?([A-H](?:[、,，\s]*[A-H])*)(?![A-Z])/i)?.[1];
      const answer = key || (/填空|判断|标点|默写/.test(question.questionType || '') ? question.answer : '');
      return {
        id: question.qId,
        title: `${question.subjectLabel || question.subjectKey} · ${question.nodeTitle || '昨日错题'}`,
        prompt: question.stem,
        subject: question.subjectKey,
        questionType: question.questionType,
        choice: Boolean(key),
        options: question.options || [],
        answer: question.answer,
        notes: question.analysis,
        fields: [{ label: key ? '填写选项字母' : '书写作答要点', answer }]
      };
    });
    const recitation = (data.recitationClozeItems || []).map(item => ({
      id: item.itemId,
      title: `${item.subjectLabel || item.subjectKey} · ${item.title}`,
      prompt: item.clozeText || item.contentText,
      subject: item.subjectKey,
      questionType: 'cloze',
      options: [],
      answer: item.contentText,
      fields: item.clozeAnswers?.length
        ? item.clozeAnswers.map(({ no, label, answer }) => ({ label: `第 ${no} 空 · ${label || '默写'}`, answer }))
        : [{ label: '书写默写要点', answer: '' }]
    }));
    return { wrong, recitation };
  }

  function renderItem(item, type, index) {
    const selfReview = item.fields.some(field => !String(field.answer || '').trim());
    return `<form class="v2-question-card" data-rum-item="${type}-${index}">
      <h4>${esc(item.title)}</h4>
      <div class="scene-preline">${esc(item.prompt)}</div>
      ${item.options.map(option => `<div>${esc(option)}</div>`).join('')}
      ${item.fields.map(field => `<label class="v2-rumination-field">${esc(field.label)}
        <input class="v2-input" type="text" autocomplete="off" required></label>`).join('')}
      <button type="submit" class="v2-btn v2-btn-sm">核验作答</button>
      ${selfReview ? '' : '<button type="button" class="v2-btn v2-btn-sm" data-rum-hint>查看参考答案</button>'}
      <p role="status" data-rum-feedback></p>
      <div data-rum-reference hidden>
        <p class="scene-preline"><strong>参考答案：</strong>${esc(item.answer)}</p>
        ${item.notes ? `<p class="scene-preline">${esc(item.notes)}</p>` : ''}
        ${selfReview ? '<button type="button" class="v2-btn v2-btn-sm" data-rum-confirm>已核对书写要点并订正</button>' : ''}
      </div>
    </form>`;
  }

  function renderGate(modalRoot, data, studentId, onUnlocked, gradeAnswerSmart) {
    const { wrong, recitation } = targetItems(data);
    const passed = new Map();
    const total = wrong.length + recitation.length;
    modalRoot.innerHTML = `
      <div class="v2-modal-backdrop" id="v2RuminationBackdrop" role="dialog" aria-modal="true" aria-labelledby="v2RuminationTitle">
        <div class="v2-modal-box" style="max-width:780px;max-height:90vh;overflow-y:auto;">
          <h3 id="v2RuminationTitle" tabindex="-1">昨日错题重做与挖空默写核验</h3>
          <p>${esc(data.ruminationDate)} · 约 15 分钟。完成核验后可领取今日讲义与训练任务。</p>
          <h4>昨日错题原题重做</h4>
          ${wrong.length ? wrong.map((item, index) => renderItem(item, 'wrong', index)).join('') : '<p>昨日没有待重做错题。</p>'}
          <h4>挖空默写核验</h4>
          ${recitation.length ? recitation.map((item, index) => renderItem(item, 'recit', index)).join('') : '<p>暂无待核验默写条目。</p>'}
          <div class="scene-actions">
            <span id="v2RuminationProgress" role="status">核验进度 0 / ${total}</span>
            <button type="button" class="v2-btn v2-btn-primary" id="v2UnlockTodayBtn" ${total ? 'disabled' : ''}>完成核验，解锁今日任务</button>
          </div>
          <p id="v2RuminationSaveMessage" role="status"></p>
        </div>
      </div>`;

    const unlock = modalRoot.querySelector('#v2UnlockTodayBtn');
    function markPassed(form, item, confirmed = false, feedback = '') {
      const answers = [...form.querySelectorAll('input')].map(input => input.value.trim());
      const result = { id: item.id, ...(confirmed ? { confirmed: true } : {}) };
      if (form.dataset.rumItem.startsWith('wrong-')) result.answer = answers[0];
      else result.answers = answers;
      passed.set(form.dataset.rumItem, result);
      form.querySelector('[data-rum-feedback]').textContent = feedback || '核验通过';
      form.querySelectorAll('input, button').forEach(control => { control.disabled = true; });
      modalRoot.querySelector('#v2RuminationProgress').textContent = `核验进度 ${passed.size} / ${total}`;
      unlock.disabled = passed.size < total;
    }

    modalRoot.querySelectorAll('[data-rum-item]').forEach(form => {
      const [kind, index] = form.dataset.rumItem.split('-');
      const item = (kind === 'wrong' ? wrong : recitation)[Number(index)];
      function gradesFor(values) {
        return item.fields.map((field, i) => String(field.answer || '').trim()
          ? gradeAnswerSmart(values[i], field.answer, {
            subject: item.subject, questionType: item.questionType, choice: item.choice, maxChoice: 'H', prompt: item.prompt
          }) : null);
      }
      form.addEventListener('submit', event => {
        event.preventDefault();
        const values = [...form.querySelectorAll('input')].map(input => input.value.trim());
        if (values.some(value => !value)) {
          form.querySelector('[data-rum-feedback]').textContent = '请先填写作答内容。';
          return;
        }
        const grades = gradesFor(values);
        const missed = grades.findIndex(grade => grade && !grade.correct);
        if (missed >= 0) {
          form.querySelector('[data-rum-feedback]').textContent = `${grades.length > 1 ? item.fields[missed].label + ' · ' : ''}${grades[missed].feedback || '请检查本题作答。'}`;
        } else if (grades.includes(null)) {
          form.querySelector('[data-rum-reference]').hidden = false;
          form.querySelector('[data-rum-feedback]').textContent = '请逐项核对已书写内容与参考答案。';
        } else {
          markPassed(form, item, false, grades.find(grade => grade.feedback)?.feedback);
        }
      });
      form.querySelector('[data-rum-hint]')?.addEventListener('click', () => {
        const reference = form.querySelector('[data-rum-reference]');
        reference.hidden = !reference.hidden;
      });
      form.querySelector('[data-rum-confirm]')?.addEventListener('click', () => {
        const values = [...form.querySelectorAll('input')].map(input => input.value.trim());
        if (values.every(Boolean) && gradesFor(values).every(grade => !grade || grade.correct)) {
          markPassed(form, item, true);
        }
      });
    });

    unlock.addEventListener('click', async () => {
      if (passed.size !== total) return;
      unlock.disabled = true;
      const message = modalRoot.querySelector('#v2RuminationSaveMessage');
      message.textContent = '正在保存核验记录…';
      try {
        const result = await window.MingshiV2Api.completeRumination({
          studentId,
          wrongQTotal: wrong.length,
          wrongQPassed: wrong.length,
          recitTotal: recitation.length,
          recitPassed: recitation.length,
          payload: {
            date: data.ruminationDate,
            wrongAnswers: wrong.map((_, index) => passed.get(`wrong-${index}`)),
            recitationAnswers: recitation.map((_, index) => passed.get(`recit-${index}`))
          }
        });
        if (!result?.unlocked) throw new Error('未能解锁，请重试。');
        modalRoot.replaceChildren();
        const store = window.MingshiV2Store;
        if (store.getState().studentId !== studentId) return;
        store.markRuminationUnlocked(result.ruminationDate || data.ruminationDate);
        window.MingshiV2App?.toast?.('已完成早读反刍核验，今日讲义与训练任务已解锁。', 'success');
        onUnlocked?.();
      } catch (error) {
        unlock.disabled = false;
        message.textContent = error.message || '核验记录未能保存，请重试。';
      }
    });

    modalRoot.querySelector('#v2RuminationTitle')?.focus();
    window.MingshiV2App?.renderMath?.(modalRoot);
  }

  async function checkAndPromptIfNeeded({ onUnlocked } = {}) {
    const store = window.MingshiV2Store;
    const state = store.getState();
    const modalRoot = document.getElementById('v2ModalRoot');
    if (opening || !store.isRuminationRequiredNow?.() || !modalRoot || modalRoot.querySelector('#v2RuminationBackdrop')) return false;

    opening = true;
    try {
      const [data, { gradeAnswerSmart }] = await Promise.all([
        window.MingshiV2Api.fetchRuminationStatus(state.studentId, 'full_time'),
        import('/public/shared/grade-answer-smart.mjs')
      ]);
      if (store.getState().studentId !== state.studentId || store.getState().activeScene !== 'full_time') return false;
      if (data.unlocked) {
        store.markRuminationUnlocked(data.ruminationDate);
        return false;
      }
      renderGate(modalRoot, data, state.studentId, onUnlocked, gradeAnswerSmart);
      return true;
    } catch (_) {
      if (store.getState().studentId !== state.studentId || store.getState().activeScene !== 'full_time') return false;
      modalRoot.innerHTML = `
        <div class="v2-modal-backdrop" id="v2RuminationBackdrop" role="alertdialog" aria-modal="true" aria-labelledby="v2RuminationErrorTitle">
          <div class="v2-modal-box"><h3 id="v2RuminationErrorTitle">早读核验暂时无法加载</h3>
            <p>请重试读取今日反刍题目。</p><button class="v2-btn v2-btn-primary" type="button" id="v2RuminationRetry">重新加载</button>
          </div>
        </div>`;
      modalRoot.querySelector('#v2RuminationRetry')?.addEventListener('click', () => {
        modalRoot.replaceChildren();
        checkAndPromptIfNeeded({ onUnlocked });
      });
      return true;
    } finally {
      opening = false;
    }
  }

  window.MingshiV2Components = window.MingshiV2Components || {};
  window.MingshiV2Components.RuminationGate = { checkAndPromptIfNeeded };
})();
