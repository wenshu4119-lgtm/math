(() => {
  'use strict';

  const api = () => window.MingshiV2Api;
  const app = () => window.MingshiV2App;

  function renderForm(root, { feature, studentId, onActivated } = {}) {
    const account = api().getSessionAuth();
    const status = account?.membershipStatus;
    const expiry = account?.membershipExpiresAt?.slice(0, 10) || '';
    const esc = api().escapeHtml;
    root.innerHTML = `
      <p class="account-membership-note">${feature ? `「${esc(feature)}」需要激活学习权益。<br>` : ''}
        <strong>${status === 'active' ? '会员已激活' : status === 'archived' ? '会员已归档' : '免费账号'}</strong>
        ${status === 'active' && expiry ? ` · 有效期至 ${esc(expiry)}` : ''}
        ${status === 'archived' ? '<br>历史灯盘与提分轨迹已保留，输入新激活码可续期。' : ''}
      </p>
      <form class="account-form" data-membership-form>
        <label>会员激活码<input class="v2-input" name="code" required maxlength="64" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>
        <button type="submit" class="v2-btn v2-btn-primary">${status === 'active' || status === 'archived' ? '续期会员' : '激活会员'}</button>
      </form>
      <p class="account-feedback" data-membership-status role="status"></p>
      <button type="button" class="account-text-button" data-membership-contact>联系线下报名 / 咨询</button>`;
    root.querySelector('[data-membership-contact]').onclick = () => window.openOfflineEnrollmentModal?.();
    const form = root.querySelector('[data-membership-form]');
    form.onsubmit = async event => {
      event.preventDefault();
      const button = form.querySelector('button');
      if (button.disabled) return;
      const message = root.querySelector('[data-membership-status]');
      button.disabled = true;
      message.textContent = '正在验证激活码…';
      try {
        await api().redeemMemberCode({ code: form.elements.code.value.trim().toUpperCase(), studentId });
        onActivated?.();
        await app().refreshSession();
        app().toast('会员权益已更新。', 'success');
      } catch (error) {
        message.textContent = error.message || '激活失败，请重试。';
      } finally { button.disabled = false; }
    };
  }

  function open(options = {}) {
    const existing = document.querySelector('dialog[data-membership-dialog]');
    if (existing?.open) return;
    const dialog = document.createElement('dialog');
    dialog.className = 'account-dialog no-print';
    dialog.dataset.membershipDialog = '';
    dialog.setAttribute('aria-labelledby', 'membershipDialogTitle');
    dialog.innerHTML = `<header class="account-dialog-head">
      <h2 id="membershipDialogTitle">会员激活与续期</h2>
      <button type="button" class="account-dismiss" data-membership-close aria-label="关闭会员窗口">×</button>
    </header><div data-membership-body></div>`;
    renderForm(dialog.querySelector('[data-membership-body]'), { ...options, onActivated: () => dialog.close() });
    dialog.querySelector('[data-membership-close]').onclick = () => dialog.close();
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    document.body.append(dialog);
    dialog.showModal();
    dialog.querySelector('[name=code]').focus();
  }

  function render(root) {
    root.innerHTML = '<section class="v2-card"><h2>会员激活与续期</h2><div data-membership-body></div></section>';
    renderForm(root.querySelector('[data-membership-body]'));
  }


  function renderAdmin(root) {
    if (!root || api().getSessionAuth()?.role !== 'admin') return;
    const statuses = { unused: '未使用', used: '已使用', revoked: '已作废' };
    const path = '/api/admin/activation-codes';
    const esc = api().escapeHtml;
    root.innerHTML = `<section class="workbench-card account-admin-tools">
      <h2>会员激活码中心</h2>
      <form class="role-account-fields" data-code-generate>
        <label>套餐<input class="v2-input" name="planName" list="activationPlanNames" maxlength="80" required></label>
        <datalist id="activationPlanNames"><option value="学期靶向消灯卡"><option value="中高考冲刺全包卡"></datalist>
        <label>有效天数<input class="v2-input" name="durationDays" type="number" min="1" max="730" value="120" required></label>
        <label>生成数量<input class="v2-input" name="count" type="number" min="1" max="50" value="1" required></label>
        <button class="v2-btn v2-btn-primary" type="submit">批量生成</button></form>
      <section class="account-receipt" data-code-receipt hidden>
        <label>新生成的激活码<textarea class="v2-input" rows="4" readonly></textarea></label>
        <div class="scene-actions"><button type="button" class="v2-btn" data-code-copy>复制全部</button>
        <button type="button" class="v2-btn" data-code-hide>收起</button></div></section>
      <form class="v2-filter-row" data-code-filter><label>查询状态 <select class="v2-select" name="status">
        <option value="">全部</option>${Object.entries(statuses).map(([key, label]) => `<option value="${key}">${label}</option>`).join('')}</select></label>
        <button class="v2-btn" type="submit">刷新</button></form>
      <p role="status" data-code-status></p>
      <div class="workbench-table-wrap" data-code-rows></div>
      <button type="button" class="v2-btn" data-code-more hidden>更多激活码</button>
      </section>`;
    const form = root.querySelector('[data-code-generate]');
    const filter = root.querySelector('[data-code-filter]');
    const receipt = root.querySelector('[data-code-receipt]');
    const output = receipt.querySelector('textarea');
    const message = root.querySelector('[data-code-status]');
    const more = root.querySelector('[data-code-more]');
    const table = root.querySelector('[data-code-rows]');
    let rows = [];
    let request = 0;

    async function load(append = false) {
      const version = ++request;
      more.disabled = true;
      try {
        const query = new URLSearchParams({ ...Object.fromEntries(new FormData(filter)), offset: append ? rows.length : 0 });
        const result = await api().requestJson(path + '?' + query);
        if (version !== request || !root.isConnected) return;
        rows = append ? [...rows, ...result.codes] : result.codes;
        more.hidden = !result.hasMore;
        table.innerHTML = rows.length ? `<table class="workbench-table"><thead><tr><th>激活码尾号</th><th>套餐</th><th>有效天数</th><th>状态</th><th>核销时间</th><th>操作</th></tr></thead>
        <tbody>${rows.map(row => `<tr><th scope="row">${esc(row.suffix)}</th><td>${esc(row.planName)}</td>
          <td>${Number(row.durationDays)}</td><td>${esc(statuses[row.status] || row.status)}</td><td>${esc(row.usedAt?.slice(0, 10) || '—')}</td>
          <td>${row.status === 'unused' ? `<button type="button" class="v2-btn v2-btn-sm" data-code-revoke="${esc(row.codeId || row.id)}">作废</button>` : '—'}</td></tr>`).join('')}</tbody></table>` : '<p>暂无激活码。</p>';
      } catch (error) {
        if (version === request) message.textContent = error.message;
      } finally {
        if (version === request) more.disabled = false;
      }
    }
    form.onsubmit = async event => {
      event.preventDefault();
      const button = form.querySelector('button');
      if (button.disabled) return;
      button.disabled = true;
      try {
        const { planName, durationDays, count } = Object.fromEntries(new FormData(form));
        const result = await api().requestJson(path, { method: 'POST', body: { planName, durationDays: Number(durationDays), count: Number(count) } });
        output.value = (result.codes || []).join('\n');
        receipt.hidden = false;
        message.textContent = '激活码已生成，请复制保存。';
        filter.elements.status.value = '';
        await load();
      } catch (error) { message.textContent = error.message; }
      finally { button.disabled = false; }
    };
    filter.onsubmit = event => { event.preventDefault(); void load(); };
    more.onclick = () => void load(true);
    receipt.querySelector('[data-code-copy]').onclick = async () => {
      try {
        await navigator.clipboard.writeText(output.value);
        message.textContent = '激活码已复制。';
      } catch (_) {
        output.select();
        message.textContent = '请复制选中的激活码。';
      }
    };
    receipt.querySelector('[data-code-hide]').onclick = () => { output.value = ''; receipt.hidden = true; };
    table.onclick = async event => {
      const button = event.target.closest('[data-code-revoke]');
      if (!button || !window.confirm('确认作废这枚未使用的激活码？')) return;
      button.disabled = true;
      try {
        await api().requestJson(path + '/revoke', { method: 'POST', body: { codeId: button.dataset.codeRevoke } });
        message.textContent = '激活码已作废。';
        await load();
      } catch (error) { message.textContent = error.message; }
      finally { button.disabled = false; }
    };
    void load();
  }

  window.MingshiV2Modules = window.MingshiV2Modules || {};
  window.MingshiV2Modules.ModuleMember = { render, open, renderAdmin };
})();
