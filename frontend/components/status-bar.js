(() => {
  'use strict';

  let settingsDialog;

  function openThresholdModal() {
    const store = window.MingshiV2Store;
    if (settingsDialog?.open) return;
    const { thresholds } = store.getState();
    const dialog = document.createElement('dialog');
    settingsDialog = dialog;
    dialog.className = 'shell-settings no-print';
    dialog.setAttribute('aria-labelledby', 'v2ThresholdTitle');
    dialog.innerHTML = `<form id="v2ThresholdForm" class="shell-settings-form">
      <header class="shell-panel-head">
        <h2 id="v2ThresholdTitle">工作台设置</h2>
        <button type="button" class="shell-icon-btn" id="v2ThresholdCloseBtn" aria-label="关闭设置">×</button>
      </header>
      <section class="shell-settings-section">
        <h3>过关阈值</h3>
        <div class="shell-setting-fields">
          <label class="field-group" for="v2YellowMinInput">
            <span class="field-label">黄灯最低正确率（%）</span>
            <input id="v2YellowMinInput" class="v2-input" type="number" min="40" max="99" value="${Number(thresholds.yellowMin)}" required>
          </label>
          <label class="field-group" for="v2GreenMinInput">
            <span class="field-label">绿灯最低正确率（%）</span>
            <input id="v2GreenMinInput" class="v2-input" type="number" min="60" max="100" value="${Number(thresholds.greenMin)}" required>
          </label>
        </div>
        <p id="v2ThresholdPreviewHint" aria-live="polite"></p>
      </section>
      <section class="shell-settings-section">
        <h3>战略弃考灰灯</h3>
        <p>未学考点显示灰灯。根据目标分屏蔽的超纲考点可在章节底部展开查看，计算有效考点数时会剔除这部分考点。</p>
      </section>
      <div class="shell-settings-actions">
        <button type="button" class="v2-btn v2-btn-sm" id="v2ThresholdResetBtn">恢复默认 80% / 90%</button>
        <button type="submit" class="v2-btn v2-btn-primary v2-btn-sm" id="v2ThresholdSaveBtn">保存并应用</button>
      </div>
    </form>`;
    const green = dialog.querySelector('#v2GreenMinInput');
    const yellow = dialog.querySelector('#v2YellowMinInput');
    const hint = dialog.querySelector('#v2ThresholdPreviewHint');
    const updateHint = () => {
      const greenMin = green.valueAsNumber;
      const yellowMin = yellow.valueAsNumber;
      yellow.setCustomValidity(yellowMin >= greenMin ? '黄灯阈值要低于绿灯阈值。' : '');
      hint.textContent = green.validity.valid && yellow.validity.valid
        ? `低于 ${yellowMin}% 为红灯，${yellowMin}%–${greenMin - 1}% 为黄灯，${greenMin}% 及以上为绿灯。`
        : '请填写有效比例，黄灯阈值要低于绿灯阈值。';
    };
    green.addEventListener('input', updateHint);
    yellow.addEventListener('input', updateHint);
    updateHint();
    dialog.querySelector('#v2ThresholdResetBtn').addEventListener('click', () => {
      green.value = '90';
      yellow.value = '80';
      updateHint();
    });
    dialog.querySelector('#v2ThresholdCloseBtn').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => {
      dialog.remove();
      settingsDialog = null;
      document.querySelector('.shell-account summary')?.focus();
    }, { once: true });
    dialog.querySelector('#v2ThresholdForm').addEventListener('submit', event => {
      event.preventDefault();
      store.setThresholds({ greenMin: green.valueAsNumber, yellowMin: yellow.valueAsNumber });
      dialog.close();
      window.MingshiV2App.toast('已更新四色消灯阈值。', 'success');
    });
    document.body.append(dialog);
    dialog.showModal();
  }

  function progressContent(stats, delivery, scopeLabel, persistent, previousPercent, cleared) {
    const colors = [
      ['green', '已过关绿灯', stats.green],
      ['yellow', '待巩固黄灯', stats.yellow],
      ['red', '薄弱红灯', stats.red],
      persistent ? ['gray', '灰灯', stats.gray + stats.lockedGray] : ['locked_gray', '战略弃考灰锁', stats.lockedGray]
    ];
    const count = value => Math.max(0, Math.round(Number(value) || 0));
    const score = value => Math.round(Number(value) || 0);
    const hasPlan = Number(delivery?.targetScore) > Number(delivery?.startScore);
    const percent = hasPlan ? Math.max(0, Math.min(100, score(delivery.progressPercent))) : 0;
    return `<div class="shell-status-lights" aria-label="${scopeLabel}四色灯盘">
      ${colors.map(([key, label, value]) => `<button type="button" class="shell-light-stat" data-v2-status-jump="${key}" title="${label}">
        <span class="v2-dot ${key === 'locked_gray' ? 'gray' : key}${key === 'green' && cleared ? ' wyj-green-pulse' : ''}" aria-hidden="true"></span>
        <span>${label}</span> <strong>${count(value)}</strong>
      </button>`).join('')}
    </div>
    <div class="shell-status-delivery">
      <span class="shell-lesson-count">2h 面授 <strong>${count(delivery?.scheduled)} 已排 / ${count(delivery?.completed)} 已上</strong></span>
      <div class="shell-score-progress">
        <span>总提分进度 <strong>${hasPlan ? percent + '%' : '待测算'}</strong></span>
        <progress max="100" value="${percent}" class="shell-progress-value" style="--shell-progress-from:${previousPercent ?? percent}%;--shell-progress-to:${percent}%" aria-label="总提分进度" aria-valuetext="${hasPlan ? `${percent}%，估算 ${score(delivery.estimatedScore)} 分，目标 ${score(delivery.targetScore)} 分` : '待测算'}"></progress>
      </div>
    </div>`;
  }

  function renderStatusBar(root, state) {
    const app = window.MingshiV2App;
    const account = app.getSession();
    const persistent = account?.role === 'student' && !account.trial;
    const stepsHidden = ['dashboard','knowledge','deeptutor'].includes(state.activeModule);
    if (['home','teacher','parent'].includes(state.activeModule) || (stepsHidden && !persistent) || (state.activeModule === 'qbank' && !account)) {
      root.replaceChildren();
      delete root.dataset.signature;
      delete root.dataset.progressScope;
      return;
    }
    const nav = window.MingshiV2Components.TopNav;
    const store = window.MingshiV2Store;
    const isAdminPage = state.activeModule === 'admin';
    const bridge = Boolean(store.getJuniorMathBridge?.());
    const title = bridge ? '初中关联知识补充' : nav.pageTitle(state);
    const subject = bridge ? 'math' : state.activeScene === 'weekend_burst' ? state.selectedSubject || 'math' : '';
    const subjectKeys = subject ? [subject] : [];
    const scopeLabel = bridge ? '初中数学' : subject ? window.MingshiV2Api.escapeHtml(store.getSubjectShortLabel?.(state.stage, subject) || '') : '';
    const stats = isAdminPage ? null : store.getStageOverviewStats(state.stage, subject || 'all');
    const delivery = isAdminPage ? null : store.getDynamicDeliveryStats?.(state.stage, subjectKeys);
    const signature = JSON.stringify([account?.studentId, state.sceneCategory, state.activeModule, title, subject, stats, delivery, bridge, state.examSubTab]);
    if (root.dataset.signature === signature) return;
    root.dataset.signature = signature;
    const scope = JSON.stringify([account?.studentId, state.stage, subject]);
    const sameScope = root.dataset.progressScope === scope;
    const previousPercent = sameScope && root.dataset.progressPercent !== undefined ? Number(root.dataset.progressPercent) : null;
    const cleared = sameScope && Number(root.dataset.redCount) > stats?.red && Number(root.dataset.greenCount) < stats?.green;
    root.dataset.progressScope = scope;
    root.dataset.progressPercent = Number(delivery?.targetScore) > Number(delivery?.startScore) ? String(Math.min(100, Math.max(0, Math.round(Number(delivery.progressPercent) || 0)))) : '0';
    root.dataset.redCount = stats?.red ?? '';
    root.dataset.greenCount = stats?.green ?? '';
    root.innerHTML = `${stepsHidden ? '' : `<h1 id="v2WorkspaceTitle" class="shell-sr-only" tabindex="-1">${title}</h1>`}
      ${stats ? `<div class="shell-status" data-workspace-status>${progressContent(stats, delivery, scopeLabel, persistent && stepsHidden, previousPercent, cleared)}</div>
        ${stepsHidden ? '' : `
        <div class="shell-step-row">
          <nav class="shell-step-nav" aria-label="四步学习导航" data-workspace-steps data-wyj-pill>${nav.stepLinks(state)}</nav>
          <div class="shell-step-utilities">
            ${bridge ? '<button type="button" class="shell-step-utility" data-return-junior-bridge>返回原工作台</button>' : ''}
            ${state.activeModule !== 'qbank' ? '<button type="button" class="shell-step-utility" data-v2-nav="qbank">九维题库中心</button>' : ''}
          </div>
        </div>`}` : ''}`;
    nav.bindStepLinks(root, app);
    root.querySelectorAll('[data-v2-status-jump]').forEach(button => {
      button.addEventListener('click', () => {
        app.navigateModule('lights', { lightFilter: button.dataset.v2StatusJump });
      });
    });
    root.querySelector('[data-return-junior-bridge]')?.addEventListener('click', store.returnFromJuniorMathBridge);
  }

  window.MingshiV2Components = window.MingshiV2Components || {};
  window.MingshiV2Components.StatusBar = { render: renderStatusBar, openThresholdModal };
})();
