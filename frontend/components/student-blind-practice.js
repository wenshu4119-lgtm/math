(() => {
  'use strict';

  const endpoint = '/api/student/blind-practice';
  const api = () => window.MingshiV2Api;
  const store = () => window.MingshiV2Store;
  const app = () => window.MingshiV2App;
  const esc = value => api().escapeHtml(value);
  const owner = () => app().getSession()?.accountId;
  let dialog;
  let pending;

  function canUse(state) {
    return !state.scenePreview && app().getSession()?.role === 'student' && api().hasPremiumAccess();
  }

  async function refresh() {
    const accountId = owner();
    if (!accountId) return [];
    if (pending?.accountId !== accountId) {
      const entry = { accountId };
      entry.promise = api().requestJson(endpoint).then(response => {
        if (owner() !== accountId) return [];
        store().syncStudentBlindLights(response.progress, { replace: true });
        return response.queue || [];
      }).finally(() => { if (pending === entry) pending = null; });
      pending = entry;
    }
    return pending.promise;
  }

  function isSafeImage(value) {
    try {
      const url = new URL(value, location.origin);
      return url.origin === location.origin || (url.protocol === 'https:' && url.hostname.endsWith('.r2.dev'));
    } catch { return false; }
  }

  function questionMarkup(question) {
    const diagram = question.diagramSvg?.trim();
    const image = diagram?.startsWith('<svg') && diagram.length <= 150000
      ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(diagram)
      : question.imageUrl && isSafeImage(question.imageUrl) ? question.imageUrl : '';
    return `<p style="white-space:pre-wrap">${esc(question.stem)}</p>${image ? `<img src="${esc(image)}" alt="题目图示" style="max-width:100%">` : ''}`;
  }

  function launch(node, opener, { sourceQuestionId, onPassed, reviewed = false, restart = false } = {}) {
    if (dialog?.open) return;
    const state = store().getState();
    if (!canUse(state)) return app().openMembership({ feature: '变式盲测' });
    if (store().isRuminationRequiredNow()) return window.MingshiV2Components.RuminationGate.checkAndPromptIfNeeded();
    const accountId = owner();
    const panel = document.createElement('dialog');
    panel.className = 'workbench-drawer workbench-node-drawer';
    panel.dataset.wyjDrawer = '';
    panel.setAttribute('aria-labelledby', 'studentBlindTitle');
    panel.innerHTML = `<header class="workbench-page-head"><h2 id="studentBlindTitle">${esc(node.title)} · 变式盲测</h2>
      <button type="button" class="v2-btn" data-wyj-drawer-close autofocus>关闭</button></header>
      <p role="status" data-student-blind-status></p><section data-student-blind-body></section>`;
    const body = panel.querySelector('[data-student-blind-body]');
    const status = panel.querySelector('[data-student-blind-status]');
    panel.addEventListener('close', () => {
      dialog = null;
      panel.remove();
    }, { once: true });
    dialog = panel;
    document.body.append(panel);
    window.WYJMotion.openDrawer(panel, opener);
    let challengeId = '';
    let busy = false;

    async function step(action, answers) {
      if (busy) return;
      busy = true;
      const control = body.querySelector('button');
      if (control) control.disabled = true;
      status.textContent = '正在读取练习…';
      try {
        const result = await api().requestJson(endpoint, { method: 'POST', body: {
          action, nodeId: node.nodeId, sourceQuestionId, challengeId, answers, restart
        } });
        if (!panel.open || owner() !== accountId) return;
        challengeId = result.challengeId || challengeId;
        if (result.progress) store().syncStudentBlindLights([result.progress]);
        if (action === 'start' && reviewed && result.sourceQuestion?.questionId === sourceQuestionId) {
          busy = false;
          return step('review');
        }
        draw(result, action);
      } catch (error) {
        status.textContent = error.message || '练习暂时无法打开，请重试。';
        if (action === 'start') body.innerHTML = '<button type="button" class="v2-btn" data-blind-step="start">重试</button>';
      } finally {
        busy = false;
        if (control?.isConnected) control.disabled = false;
      }
    }

    function draw(result, action) {
      status.textContent = result.message || '';
      const feedback = (result.grading || []).filter(grade => grade.feedback);
      const details = feedback.length ? `<ul>${feedback.map(grade =>
        `<li>第 ${esc(grade.number)} 题 · ${esc(grade.feedback)}</li>`).join('')}</ul>` : '';
      if (result.sourceQuestion) {
        const question = result.sourceQuestion;
        body.innerHTML = `<h3>原题解析</h3>${questionMarkup(question)}
          ${question.options.map(option => `<p>${esc(option.key)}. ${esc(option.label)}</p>`).join('')}
          <p><strong>参考答案</strong> ${esc(question.answer)}</p>
          <p style="white-space:pre-wrap">${esc(question.analysis || '')}</p>
          <button type="button" class="v2-btn v2-btn-primary" data-blind-step="review">已看完解析，开始变式盲测</button>`;
      } else if (result.progress?.light === 'green') {
        status.textContent = action === 'submit' ? '本轮全对，已亮绿灯（独立过关）。' : '该考点已独立过关。';
        body.innerHTML = details + (onPassed
          ? '<button type="button" class="v2-btn v2-btn-primary" data-blind-next>继续下一考点</button>' : '');
      } else if (result.questions.length) {
        status.textContent = '已看解析，灯色不变。提交变式盲测后按实际正确率判色。';
        body.innerHTML = `<form>${result.questions.map((question, index) => `<fieldset class="v2-card" data-blind-question="${esc(question.questionId)}">
          <legend>第 ${index + 1} 题</legend>${questionMarkup(question)}
          ${question.options.map(option => `<p>${esc(option.key)}. ${esc(option.label)}</p>`).join('')}
          <label>${question.options.length ? '填写选项字母，多选可连写' : '填写答案'} <input class="v2-input" name="answer" required maxlength="1500" autocomplete="off"></label>
          </fieldset>`).join('')}
          <button class="v2-btn v2-btn-primary" type="submit">提交变式盲测</button></form>`;
      } else {
        if (result.answered) status.textContent = `本轮答对 ${result.correctCount} / ${result.total} 题，${result.progress?.light === 'yellow' ? '黄灯' : '红灯'}，可继续巩固。`;
        body.innerHTML = `${details}<button type="button" class="v2-btn" data-blind-step="retry">读取下一组变式</button>`;
      }
      app().renderMath(body);
      body.querySelector('input, button')?.focus();
    }

    body.addEventListener('click', event => {
      const next = event.target.closest('[data-blind-next]');
      if (next) {
        panel.addEventListener('close', onPassed, { once: true });
        window.WYJMotion.closeDrawer(panel);
        return;
      }
      const button = event.target.closest('[data-blind-step]');
      if (button) step(button.dataset.blindStep);
    });
    body.addEventListener('submit', event => {
      event.preventDefault();
      const questions = [...event.target.querySelectorAll('[data-blind-question]')];
      step('submit', questions.map(question => ({
        questionId: question.dataset.blindQuestion, answer: question.querySelector('input').value.trim()
      })));
    });
    step('start');
  }

  window.StudentBlindPractice = { canUse, refresh, launch };
})();
