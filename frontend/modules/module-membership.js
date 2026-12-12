(() => {
  'use strict';

  const api = () => window.MingshiV2Api;
  const app = () => window.MingshiV2App;
  const escape = value => api().escapeHtml(String(value ?? ''));
  const request = (path = '', body) => api().requestJson('/api/v1/membership' + path,
    body ? { method: 'POST', body } : {});
  const date = value => String(value || '').slice(0, 10);
  const planBenefits = ['全科目录与题干预览', '拍卷诊断档案', '答案与 4+2 精细解析',
    '在线作答与消灯记录', 'DeepTutor 拍照答疑', 'Word 讲义下载'];
  const skeleton = '<div class="membership-skeleton" role="status" aria-label="正在加载"></div>';

  function openUpgrade(feature) {
    if (window.guardPaidFeature && !api().hasPremiumAccess()) return window.guardPaidFeature(feature);
    return app().openMembership();
  }

  function planCard(plan, current, paymentConfigured) {
    const free = plan.planId === 'free';
    const amount = plan.priceCents
      ? new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY' }).format(plan.priceCents / 100)
      : '联系教务咨询';
    const benefits = free ? planBenefits.slice(0, 2) : planBenefits;
    return `<article class="membership-plan${current ? ' membership-plan-active' : ''}">
      <h3>${escape(plan.title)}</h3><div class="membership-price">
        ${free ? '免费' : `${escape(amount)} <small>· ${plan.durationDays} 天</small>`}</div>
      <p>${escape(plan.description)}</p><ul>${benefits.map(label => `<li>${label}</li>`).join('')}</ul>
      ${free ? '' : `<div class="membership-plan-actions">
        <button class="v2-btn" type="button" data-open="offline" data-plan="${escape(plan.planId)}">联系线下办理</button>
        ${paymentConfigured && plan.priceCents ? `<button class="v2-btn v2-btn-primary" type="button" data-open="online"
          data-plan="${escape(plan.planId)}">扫码开通</button>` : ''}
      </div>`}
    </article>`;
  }

  async function showCheckout(panel, paymentUrl, refresh) {
    const url = new URL(paymentUrl);
    if (url.protocol !== 'https:') throw new Error('支付链接格式不正确。');
    panel.hidden = false;
    panel.innerHTML = `<h3>扫码完成付款</h3><p>付款后请刷新会员状态。</p>
      <div class="membership-payment-qr"></div>
      <a class="v2-btn v2-btn-primary" href="${escape(url.href)}" target="_blank" rel="noopener noreferrer">打开支付页</a>
      <button type="button" class="v2-btn">刷新会员状态</button>`;
    panel.querySelector('button').onclick = refresh;
    try {
      const { default: createQr } = await import('/public/membership/qrcode.js');
      const code = createQr(0, 'M');
      code.addData(url.href);
      code.make();
      const image = new Image(208, 208);
      image.alt = '扫码打开本次订单支付页';
      image.src = code.createDataURL(4, 16);
      panel.querySelector('.membership-payment-qr').append(image);
    } catch {
      panel.querySelector('.membership-payment-qr')?.remove();
    }
    panel.scrollIntoView({ block: 'nearest' });
  }

  function feedbackRun(button, status, action) {
    return async () => {
      button.disabled = true;
      status.textContent = '';
      try { await action(); }
      catch (error) { status.textContent = error.message || '操作失败，请重试。'; }
      finally { button.disabled = false; }
    };
  }

  async function showPlans(shell, state) {
    const { plans, subscription, premium, paymentConfigured, canUpgrade, selfRegistered } = await request();
    if (!shell.isConnected) return;
    const session = app().getSession();
    const register = () => app().openRegistration();
    const current = subscription?.planId || (premium ? '' : 'free');
    const label = subscription ? `${escape(subscription.title)} · 有效期至 ${escape(date(subscription.expiresAt))}`
      : premium ? '学习权益已开通' : '当前使用免费体验版';
    shell.innerHTML = `<header class="membership-header"><div><h2>会员套餐与开通</h2><p>${label}</p></div>
      ${session ? '' : '<button type="button" class="v2-btn v2-btn-primary" data-mem-register>免费注册 / 登录</button>'}
      </header><div class="membership-plans">${plans.map(plan => planCard(plan, plan.planId === current, paymentConfigured)).join('')}</div>
      <section class="membership-panel"><h3>兑换激活码</h3>
        <form class="membership-form" id="memRedeemForm">
          <label>会员激活码 <input class="v2-input" id="memCodeInput" name="code" maxlength="64"
            placeholder="KDXD-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX" required autocomplete="off"></label>
          <button class="v2-btn v2-btn-primary" type="submit">兑换并开通</button>
        </form><p class="membership-feedback" role="status" data-status></p>
      </section><section class="membership-panel" data-checkout hidden></section>`;
    const form = shell.querySelector('#memRedeemForm');
    const status = shell.querySelector('[data-status]');
    const refresh = async () => {
      await api().restoreSessionAuth();
      await app().refreshSession();
      if (shell.isConnected) await showPlans(shell, state);
    };
    shell.querySelector('[data-mem-register]')?.addEventListener('click', register);
    form.onsubmit = event => {
      event.preventDefault();
      const code = form.elements.code.value.trim();
      const legacy = !selfRegistered && /^MXU-/i.test(code);
      if (!canUpgrade && !legacy) return register();
      void feedbackRun(form.querySelector('button'), status, async () => {
        status.textContent = '正在验证激活码…';
        if (legacy) await api().redeemMemberCode({ code, studentAlias: state.studentAlias || '学员' });
        else await request('/redeem', { code });
        app().toast('会员已开通。', 'success');
        await refresh();
      })();
    };
    for (const button of shell.querySelectorAll('[data-open]')) {
      button.onclick = feedbackRun(button, status, async () => {
        const channel = button.dataset.open;
        if (!canUpgrade) {
          if (channel === 'offline') return window.openOfflineEnrollmentModal?.();
          return register();
        }
        const order = await request('/opening', { planId: button.dataset.plan, channel });
        if (channel === 'online') return showCheckout(shell.querySelector('[data-checkout]'), order.paymentUrl, refresh);
        status.textContent = '已向教务提交办理申请。';
        window.openOfflineEnrollmentModal?.();
      });
    }
  }

  function render(root, state) {
    root.innerHTML = `<section class="membership-shell" aria-label="会员套餐与开通">${skeleton}</section>`;
    const shell = root.firstElementChild;
    void showPlans(shell, state).catch(error => {
      if (!shell.isConnected) return;
      shell.innerHTML = '<div class="membership-panel"><p role="status"></p><button type="button" class="v2-btn">重新读取</button></div>';
      shell.querySelector('p').textContent = error.message || '暂时无法读取会员套餐。';
      shell.querySelector('button').onclick = () => render(root, state);
    });
  }

  function renderAdmin(root) {
    return window.MingshiV2Modules.ModuleAdminAccounts?.renderMembership(root);
  }

  window.MingshiV2Membership = { openUpgrade, renderAdmin };
  window.MingshiV2Modules = window.MingshiV2Modules || {};
  window.MingshiV2Modules.ModuleMember = { render };
})();
