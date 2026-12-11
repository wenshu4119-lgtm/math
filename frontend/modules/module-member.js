(() => {
  'use strict';

  const api = () => window.MingshiV2Api;
  const app = () => window.MingshiV2App;
  const esc = value => api().escapeHtml(value);
  const bands = { all: '全部套餐', senior: '高中冲刺', junior: '中考冲刺', art: '艺考文化课' };
  const bandNames = { senior: '高中', junior: '初中', art: '艺考文化课' };
  const subjectNames = { cn: '语文', math: '数学', en: '英语', phys: '物理', chem: '化学', bio: '生物', politics: '道德与法治 / 思想政治', hist: '历史', geo: '地理' };
  const scopeNames = { free: '每科每模块首项完整体验', single_subject: '锁定 1 科，可叠加开通', all_subjects: '对应学段全科', full_sprint: '对应学段全科与面授' };
  const isInternalArt = account => api().getArtLearningScope?.(account)?.internal === true;
  const heading = account => isInternalArt(account) ? '会员权益' : '会员套餐与开通';

  function groupBenefits(subscriptions) {
    const plans = new Map();
    for (const item of subscriptions) {
      const title = item.title?.trim();
      if (!title) continue;
      if (!plans.has(title)) plans.set(title, new Map());
      const scopes = plans.get(title);
      const band = bandNames[item.allowedBand] || '';
      const expiry = item.expiresAt?.slice(0, 10) || '';
      const subject = subjectNames[item.allowedSubject] || item.allowedSubject || '';
      const key = JSON.stringify([band, expiry, Boolean(subject)]);
      if (!scopes.has(key)) scopes.set(key, { band, expiry, subjects: new Set() });
      if (subject) scopes.get(key).subjects.add(subject);
    }
    return plans;
  }

  function planCard(plan, current) {
    const price = Number(plan.priceCents);
    return `<article class="membership-plan${current ? ' membership-plan-active' : ''}${plan.planCode === 'senior_single' ? ' membership-plan-featured' : ''}">
      <div class="membership-plan-top"><h3>${esc(plan.title)}</h3>${plan.badgeText ? `<span class="membership-badge">${esc(plan.badgeText)}</span>` : ''}</div>
      <p class="membership-scope">${esc(scopeNames[plan.scopeType] || '')}${current ? ' · 当前权益' : ''}</p>
      ${plan.scopeType === 'free' ? '<p class="membership-price">免费</p>' : `<p class="membership-price">${price > 0 ? `¥${(price / 100).toFixed(2)} <small> / </small>` : ''}<small>${Number(plan.defaultDays || plan.durationDays)} 天</small></p>`}
      ${plan.description ? `<p>${esc(plan.description)}</p>` : ''}
      ${Array.isArray(plan.features) && plan.features.length ? `<ul>${plan.features.map(item => `<li>${esc(item)}</li>`).join('')}</ul>` : ''}
    </article>`;
  }

  function comparison(plans) {
    const learning = plan => plan.scopeType === 'free' ? '—' : plan.scopeType === 'single_subject' ? '所选 1 科' : '对应学段全科';
    const rows = [
      ['目录与题干预览', () => '全科'],
      ['解析、知识卡、在线讲义与诊断', plan => plan.scopeType === 'free' ? '每科各首项' : learning(plan)],
      ['Word 讲义与避坑手册', learning],
      ['DeepTutor 拍照答疑', learning],
      ['1 对 1 面授、模考与家长周报', plan => plan.scopeType === 'full_sprint' ? '含面授派单' : '—']
    ];
    return `<h3>权益对比</h3><div class="membership-comparison" tabindex="0" role="region" aria-label="套餐权益对比">
      <table><thead><tr><th scope="col">权益</th>${plans.map(plan => `<th scope="col">${esc(plan.title)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(([label, value]) => `<tr><th scope="row">${label}</th>${plans.map(plan => `<td>${value(plan)}</td>`).join('')}</tr>`).join('')}</tbody></table>
    </div>`;
  }

  function renderForm(root, { feature, message, trackBand, studentId, trialSubject, redeem, onActivated, onLogin } = {}) {
    const account = api().getSessionAuth();
    const internalArt = isInternalArt(account);
    const canRedeem = ['student', 'parent'].includes(account?.role);
    const trial = trialSubject && window.MrxuTrialAccess;
    let filter = Object.hasOwn(bands, trackBand) ? trackBand : 'all';
    let activeStudentId = studentId || '';
    let data;
    let sequence = 0;
    let selectionCode = '';
    root.innerHTML = `
      ${trial ? trial.actions(trialSubject) : !internalArt && (message || feature) ? `<p class="membership-lock-note" role="status">${esc(message || `「${feature}」需要开通相应学习权益。`)}</p>` : ''}
      ${!trial || canRedeem ? `<section class="membership-redemption" aria-label="兑换激活码"${trial ? ' hidden' : ''}>
        <div data-current-benefits></div>
        ${canRedeem ? `<form class="membership-form" data-membership-form>
          ${account.role === 'parent' ? '<label>开通学员<select class="v2-select" name="studentId" required disabled><option value="">正在读取绑定学员…</option></select></label>' : ''}
          <label>会员激活码<input class="v2-input" name="code" required maxlength="64" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>
          <fieldset class="membership-subject-choice" data-subject-choice hidden><legend>请选择要授权的学科</legend>
            <select class="v2-select" aria-label="请选择要爆破的目标学科" name="allowedSubject" disabled></select>
            <div data-member-subject-list></div>
            <div class="scene-actions" data-member-subject-actions hidden><button class="v2-btn v2-btn-sm" type="button" data-member-subject-all>全选当前学段</button>
              <button class="v2-btn v2-btn-sm" type="button" data-member-subject-none>清空</button></div>
          </fieldset>
          <button type="submit" class="v2-btn v2-btn-primary"${account.role === 'parent' ? ' disabled' : ''}>兑换激活码</button>
        </form><p class="account-feedback" data-membership-status role="status"></p>` : !account ? '<button type="button" class="v2-btn v2-btn-primary" data-membership-login>登录后兑换激活码</button>' : ''}
        ${internalArt || trial ? '' : '<button type="button" class="account-text-button" data-membership-contact>联系线下报名 / 咨询</button>'}
      </section>` : ''}
      ${internalArt ? '' : `<div class="membership-filters" role="group" aria-label="按学段筛选套餐" data-membership-filters>${Object.entries(bands).map(([value, label]) =>
        `<button type="button" class="v2-btn v2-btn-sm" data-plan-filter="${value}" aria-pressed="${value === filter}">${label}</button>`).join('')}</div>
      <div data-membership-catalog><p role="status">正在读取会员套餐…</p></div>`}`;
    root.querySelector('[data-membership-contact]')?.addEventListener('click', () => window.openOfflineEnrollmentModal?.());
    const login = root.querySelector('[data-membership-login]');
    if (login) login.onclick = () => { onLogin?.(); app()?.openLogin(); };
    const form = root.querySelector('[data-membership-form]');
    const focusRedemption = () => {
      if (form) {
        form.closest('.membership-redemption').hidden = false;
        form.elements.code.focus();
      } else {
        onLogin?.();
        app()?.openRedemptionLogin();
      }
    };
    if (trial) trial.bind(root, {
      onLogin: () => {
        if (!account) { onLogin?.(); app()?.openLogin(); }
        else app()?.toast('当前账号已登录，可直接兑换激活码。');
      },
      onRedeem: focusRedemption
    });
    if (redeem && form) requestAnimationFrame(focusRedemption);
    const status = root.querySelector('[data-membership-status]');
    const catalog = root.querySelector('[data-membership-catalog]');
    const filters = root.querySelector('[data-membership-filters]');
    const picker = form?.elements.studentId;
    const subject = form?.elements.allowedSubject;
    const subjectChoice = form?.querySelector('[data-subject-choice]');
    const subjectList = form?.querySelector('[data-member-subject-list]');
    const subjectActions = form?.querySelector('[data-member-subject-actions]');
    const submit = form?.querySelector('button[type=submit]');
    const currentBenefits = root.querySelector('[data-current-benefits]');

    function renderCatalog() {
      if (!data || !catalog) return;
      const activePlans = new Set(data.subscriptions?.map(item => item.planCode) || []);
      if (data.subscription?.planCode) activePlans.add(data.subscription.planCode);
      const plans = (data.plans || []).filter(plan => filter === 'all' || [filter, 'all'].includes(plan.trackBand));
      catalog.innerHTML = plans.length ? `<div class="membership-plans">${plans.map(plan => planCard(plan, activePlans.has(plan.planCode))).join('')}</div>${comparison(plans)}`
        : '<p role="status">暂无此学段套餐。</p>';
    }

    function renderBenefits() {
      const subscriptions = data.subscriptions || (data.subscription ? [data.subscription] : []);
      const current = groupBenefits(subscriptions);
      const expiry = account?.membershipExpiresAt?.slice(0, 10);
      if (current.size) {
        currentBenefits.innerHTML = `<strong>当前权益</strong><ul class="membership-current-list">${[...current].map(([title, scopes]) => {
          const details = [...scopes.values()].map(({ band, expiry, subjects }) => {
            const scope = [band, [...subjects].join('、')].filter(Boolean).join(' · ');
            return [scope, expiry && `有效期至 ${expiry}`].filter(Boolean).join(' · ');
          }).filter(Boolean);
          return `<li><strong>${esc(title)}</strong>${details.map(detail => `<div>${esc(detail)}</div>`).join('')}</li>`;
        }).join('')}</ul>`;
        return;
      }
      if (!canRedeem) return;
      if (account.role === 'parent' && !activeStudentId) {
        currentBenefits.textContent = '绑定学员后即可兑换激活码。';
      } else if (data.premium || (account.role === 'student' && account.membershipStatus === 'active')) {
        currentBenefits.textContent = `会员已激活${expiry ? ` · 有效期至 ${expiry}` : ''}`;
      } else if (internalArt) {
        currentBenefits.textContent = '艺考全脱产学员可在此查看权益或兑换激活码。';
      } else {
        currentBenefits.textContent = account.role === 'student' && account.membershipStatus === 'archived'
          ? '会员已到期，可兑换新激活码。' : '免费体验版';
      }
    }

    async function load() {
      const version = ++sequence;
      if (picker) picker.disabled = submit.disabled = true;
      try {
        const params = activeStudentId ? '?' + new URLSearchParams({ studentId: activeStudentId }) : '';
        const result = await api().requestJson('/api/v1/membership' + params);
        if (version !== sequence || !root.isConnected) return;
        if (picker) {
          const students = result.students || [];
          const selected = students.find(student => student.studentId === activeStudentId) || students[0];
          picker.replaceChildren(...(students.length ? students.map(student => new Option(student.displayName, student.studentId)) : [new Option('尚未绑定学员', '')]));
          picker.disabled = submit.disabled = !selected;
          if (selected) {
            picker.value = selected.studentId;
            if (activeStudentId !== selected.studentId) {
              activeStudentId = selected.studentId;
              void load();
              return;
            }
          } else activeStudentId = '';
        }
        data = result;
        renderBenefits();
        renderCatalog();
      } catch (error) {
        if (version !== sequence || !root.isConnected) return;
        const content = catalog || currentBenefits;
        if (!content) return;
        content.innerHTML = '<p role="status">暂时无法读取会员权益。</p><button type="button" class="v2-btn">重新读取</button>';
        content.querySelector('button').onclick = () => { void load(); };
        if (status && picker) status.textContent = error.message || '暂时无法读取绑定学员。';
      }
    }

    filters?.addEventListener('click', event => {
      const button = event.target.closest('[data-plan-filter]');
      if (!button) return;
      filter = button.dataset.planFilter;
      root.querySelectorAll('[data-plan-filter]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      renderCatalog();
    });
    void load();
    if (!form) return;

    function resetSubject() {
      selectionCode = '';
      subject.disabled = subjectChoice.hidden = true;
      subject.required = false;
      subject.replaceChildren();
      subjectList.replaceChildren();
      subjectActions.hidden = true;
      submit.textContent = '兑换激活码';
    }
    const toggle = checked => {
      for (const input of subjectList.querySelectorAll('input')) input.checked = checked;
    };
    form.querySelector('[data-member-subject-all]').onclick = () => toggle(true);
    form.querySelector('[data-member-subject-none]').onclick = () => toggle(false);
    form.elements.code.oninput = resetSubject;
    if (picker) picker.onchange = () => {
      activeStudentId = picker.value;
      form.elements.code.value = '';
      status.textContent = '';
      resetSubject();
      void load();
    };
    form.onsubmit = async event => {
      event.preventDefault();
      if (submit.disabled) return;
      const code = form.elements.code.value.trim().toUpperCase();
      const selecting = selectionCode === code;
      const allowedSubject = selecting && !subject.disabled ? subject.value : '';
      const allowedSubjects = selecting ? new FormData(form).getAll('allowed_subjects') : [];
      if (selecting && subject.disabled && !allowedSubjects.length) {
        status.textContent = '请选择至少一门报名学科。';
        subjectList.querySelector('input')?.focus();
        return;
      }
      submit.disabled = true;
      form.elements.code.disabled = true;
      if (picker) picker.disabled = true;
      status.textContent = '正在验证激活码…';
      try {
        await api().redeemMemberCode({ code, studentId: activeStudentId, allowedSubject, allowedSubjects });
        form.reset();
        resetSubject();
        status.textContent = '会员权益已更新。';
        onActivated?.();
        await app().refreshSession();
        app().toast('会员权益已更新。', 'success');
        if (root.isConnected && !onActivated) await load();
      } catch (error) {
        if (error.code === 'activation_subject_required' && error.data?.subjects?.length) {
          const band = bandNames[error.data.allowedBand];
          subjectChoice.hidden = false;
          const name = item => band ? `${band} · ${item.label}` : item.label;
          const multiple = error.data.multiple === true;
          subject.disabled = subject.hidden = multiple;
          subjectActions.hidden = !multiple;
          subject.required = !multiple;
          if (multiple) {
            subjectList.replaceChildren(...error.data.subjects.map(item => {
              const label = document.createElement('label');
              const input = document.createElement('input');
              input.type = 'checkbox';
              input.name = 'allowed_subjects';
              input.value = item.value;
              input.checked = allowedSubjects.includes(item.value);
              label.append(input, ` ${name(item)}`);
              return label;
            }));
          } else {
            subjectList.replaceChildren();
            subject.replaceChildren(new Option('选择目标学科', ''), ...error.data.subjects.map(item => new Option(name(item), item.value)));
          }
          selectionCode = code;
          submit.textContent = '确认并激活';
          (multiple ? subjectList.querySelector('input') : subject)?.focus();
        }
        status.textContent = error.message || '激活失败，请重试。';
      } finally {
        submit.disabled = form.elements.code.disabled = false;
        if (picker) picker.disabled = false;
      }
    };
  }

  function open(options = {}) {
    const existing = document.querySelector('dialog[data-membership-dialog]');
    if (existing?.open) return;
    const dialog = document.createElement('dialog');
    dialog.className = 'account-dialog membership-catalog-dialog no-print';
    dialog.dataset.membershipDialog = '';
    if (options.trialSubject) dialog.dataset.membershipTrial = '';
    dialog.setAttribute('aria-labelledby', 'membershipDialogTitle');
    dialog.innerHTML = `<header class="${options.trialSubject ? 'trial-upgrade-head' : 'account-dialog-head'}">
      <h2 id="membershipDialogTitle">${heading(api().getSessionAuth())}</h2>
      <button type="button" class="account-dismiss" data-membership-close aria-label="关闭会员窗口">${options.trialSubject && window.MrxuIcons?.icon('x', 20) || '×'}</button>
    </header><div class="membership-catalog-body" data-membership-body></div>`;
    dialog.querySelector('[data-membership-close]').onclick = () => dialog.close();
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    document.body.append(dialog);
    renderForm(dialog.querySelector('[data-membership-body]'), { ...options, onActivated: () => dialog.close(), onLogin: () => dialog.close() });
    dialog.showModal();
  }

  function render(root) {
    root.innerHTML = `<section class="v2-card"><h2>${heading(api().getSessionAuth())}</h2><div class="membership-catalog-body" data-membership-body></div></section>`;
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
