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

  function adminPlan(plan) {
    return `<form class="membership-form" data-edit-plan="${escape(plan.planId)}">
      <strong>${escape(plan.title)}</strong>
      <label>有效天数 <input class="v2-input" name="duration" type="number" min="1" max="1095" required value="${plan.durationDays}"></label>
      <label>线上价格（元） <input class="v2-input" name="price" type="number" min="0.01" max="1000000" step="0.01"
        value="${plan.priceCents ? escape((plan.priceCents / 100).toFixed(2)) : ''}"></label>
      <label class="membership-check"><input name="active" type="checkbox"${plan.active ? ' checked' : ''}> 上架</label>
      <button type="submit" class="v2-btn v2-btn-sm">保存</button>
    </form>`;
  }

  function adminCode(code, labels) {
    const status = code.redeemed_at ? '已兑换' : code.revoked_at ? '已作废'
      : Date.parse(code.expires_at) <= Date.now() ? '已过期' : '待兑换';
    return `<li><div><strong>尾号 ${escape(code.code_suffix)}</strong><small>
        ${[labels[code.plan_id], status, code.redeemed_login || code.assigned_login].filter(Boolean).map(escape).join(' · ')}
      </small></div>
      ${status === '待兑换' ? `<button class="v2-btn v2-btn-sm" type="button" data-revoke="${escape(code.code_id)}">作废</button>` : ''}
    </li>`;
  }

  function adminOrder(order, labels) {
    const status = { pending: '待办理', approved: '已开通', cancelled: '已关闭' }[order.status];
    return `<li><div><strong>${escape(order.display_name)} · ${escape(order.login_name)}</strong>
      <small>${escape(labels[order.plan_id])} · ${order.channel === 'online' ? '扫码支付' : '线下办理'} · ${status} · ${escape(date(order.created_at))}</small></div>
      ${order.channel === 'offline' && order.status === 'pending' ? `<div>
        <button class="v2-btn v2-btn-sm v2-btn-primary" type="button" data-opening="approved" data-order="${escape(order.request_id)}">确认开通</button>
        <button class="v2-btn v2-btn-sm" type="button" data-opening="cancelled" data-order="${escape(order.request_id)}">关闭申请</button></div>` : ''}
    </li>`;
  }

  async function renderAdmin(root, message = '', generatedCodes = []) {
    if (!root) return;
    root.innerHTML = skeleton;
    let data;
    try { data = await request('/admin'); }
    catch (error) { root.textContent = error.message || '暂时无法读取会员管理。'; return; }
    if (!root.isConnected) return;
    const paid = data.plans.filter(plan => plan.planId !== 'free');
    const labels = Object.fromEntries(paid.map(plan => [plan.planId, plan.title]));
    root.innerHTML = `<section class="membership-panel"><h3>会员套餐</h3>${paid.map(adminPlan).join('')}
      <p class="membership-note">填写线上价格后，可配合支付回调开通扫码支付。</p>
      <h3>套餐激活码</h3><form class="membership-form" data-new-code>
        <label>套餐 <select class="v2-select" name="plan" required>
          ${paid.filter(plan => plan.active).map(plan => `<option value="${escape(plan.planId)}">${escape(plan.title)}</option>`).join('')}
        </select></label>
        <label>数量 <input class="v2-input" name="count" type="number" value="1" min="1" max="10" required></label>
        <label>指定学员账号（选填） <input class="v2-input" name="login" maxlength="48"></label>
        <button type="submit" class="v2-btn v2-btn-primary">生成激活码</button></form>
      <p role="status" class="membership-feedback" data-status>${escape(message)}</p>
      ${generatedCodes.length ? `<label>复制本次生成的完整激活码
        <textarea readonly class="v2-input membership-code-text" rows="${Math.min(generatedCodes.length, 5)}">${escape(generatedCodes.join('\n'))}</textarea>
        </label>` : ''}
      <ul class="membership-admin-list">${data.codes.map(code => adminCode(code, labels)).join('') || '<li>尚无套餐激活码。</li>'}</ul>
      <h3>待办理提醒与订单</h3>
      <ul class="membership-admin-list">${data.requests.map(order => adminOrder(order, labels)).join('') || '<li>尚无办理申请。</li>'}</ul>
    </section>`;
    const status = root.querySelector('[data-status]');
    const run = (button, path, payload, notice) => feedbackRun(button, status, async () => {
      const result = await request('/admin/' + path, payload);
      await renderAdmin(root, notice, result.codes || generatedCodes);
    })();
    for (const form of root.querySelectorAll('[data-edit-plan]')) {
      form.onsubmit = event => {
        event.preventDefault();
        const { duration, price, active } = form.elements;
        void run(form.querySelector('button'), 'plan', { planId: form.dataset.editPlan, durationDays: Number(duration.value),
          priceCents: price.value ? Math.round(Number(price.value) * 100) : null, active: active.checked }, '套餐已保存。');
      };
    }
    const create = root.querySelector('[data-new-code]');
    create.onsubmit = event => {
      event.preventDefault();
      const { plan, count, login } = create.elements;
      void run(create.querySelector('button'), 'codes', { planId: plan.value, count: Number(count.value), loginName: login.value }, '激活码已生成。');
    };
    for (const button of root.querySelectorAll('[data-revoke]')) {
      button.onclick = () => run(button, 'revoke', { codeId: button.dataset.revoke }, '激活码已作废。');
    }
    for (const button of root.querySelectorAll('[data-opening]')) {
      button.onclick = () => {
        const action = button.dataset.opening;
        if (action === 'approved' && !window.confirm('已核验该学员的线下办理凭证，确认开通套餐？')) return;
        void run(button, 'opening', { requestId: button.dataset.order, action }, action === 'approved' ? '学员权益已开通。' : '申请已关闭。');
      };
    }
  }

  window.MingshiV2Membership = { openUpgrade, renderAdmin };
  window.MingshiV2Modules = window.MingshiV2Modules || {};
  window.MingshiV2Modules.ModuleMember = { render };
})();
