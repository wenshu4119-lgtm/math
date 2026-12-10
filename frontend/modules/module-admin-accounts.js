(() => {
  'use strict';

  const api = () => window.MingshiV2Api;
  const family = () => window.MingshiV2Components?.FamilyBinding;
  const studentProfile = () => window.MingshiV2Components?.AdminStudentProfile;
  const esc = value => api().escapeHtml(value ?? '');
  const endpoint = '/api/admin/';
  const roles = { student: '学生', parent: '家长', teacher: '授课老师', admin: '管理员' };
  const subjects = { cn: '语文', math: '数学', en: '英语', phys: '物理', chem: '化学', bio: '生物', politics: '政治', hist: '历史', geo: '地理' };
  const memberships = { free: '免费', active: '已激活', archived: '已归档' };
  const get = (path, params = {}) => api().requestJson(endpoint + path + '?' + new URLSearchParams(params));
  const post = (path, body) => api().requestJson(endpoint + path, { method: 'POST', body });
  const id = row => row.accountId || row.id;
  const enabled = row => row.status ? row.status === 'active' : Boolean(row.active);
  const options = values => Object.entries(values).map(([key, label]) => `<option value="${key}">${label}</option>`).join('');
  const password = (name = 'password', label = '初始密码') =>
    `<label>${label}<input name="${name}" class="v2-input" type="password" minlength="10" maxlength="128" autocomplete="new-password" required></label>`;
  const bands = { junior: '中考冲刺', senior: '高中冲刺', art: '艺考文化课', all: '全部学段' };
  const scopes = { free: '免费体验', single_subject: '单科学习', all_subjects: '学段全科', full_sprint: '全脱产 / 冲刺' };
  const picker = () => window.MingshiEnrolledSubjects;
  const membership = (path = '', body) => api().requestJson('/api/v1/membership/admin' + path,
    body ? { method: 'POST', body } : {});
  const planCode = plan => plan.planCode || plan.planId;
  const paidPlans = plans => plans.filter(plan => plan.scopeType !== 'free' && plan.active);
  const planOptions = plans => plans.map(plan => `<option value="${esc(planCode(plan))}">${esc(plan.title)}</option>`).join('');
  const formatDate = value => String(value || '').slice(0, 10);

  function parentLinkMarkup() {
    return '<div data-admin-parent-link><button type="button" class="v2-btn v2-btn-sm" data-staff-icon="copy" data-staff-tool>复制家长免密战报链接</button>' +
      '<p role="status" hidden></p><input class="v2-input" aria-label="家长免密战报链接" readonly hidden></div>';
  }

  function bindParentLink(root, studentId) {
    const panel = root.querySelector('[data-admin-parent-link]');
    if (!panel || !studentId) return;
    const button = panel.querySelector('button');
    const status = panel.querySelector('[role=status]');
    const fallback = panel.querySelector('input');
    button.addEventListener('click', async () => {
      button.disabled = true;
      status.hidden = true;
      fallback.hidden = true;
      fallback.value = '';
      try {
        const { url, expiresAt } = await post('parent-report-link', { studentId });
        const expiry = new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', dateStyle: 'medium',
          timeStyle: 'short' }).format(new Date(expiresAt));
        try {
          await navigator.clipboard.writeText(url);
          status.textContent = '链接已复制，有效至 ' + expiry + '。';
        } catch {
          fallback.value = url;
          fallback.hidden = false;
          fallback.focus();
          fallback.select();
          status.textContent = '请手动复制选中的链接，有效至 ' + expiry + '。';
        }
      } catch (error) {
        status.textContent = error.message || '暂时无法生成免密链接，请稍后重试。';
      } finally {
        status.hidden = false;
        button.disabled = false;
      }
    });
  }

  function subjectFields() {
    return `<label data-admin-form-conditional hidden>授权学段<select class="v2-select" name="allowedBand">
      <option value="">按学员档案或套餐范围</option>${options({ senior: bands.senior, junior: bands.junior, art: bands.art })}</select></label>
      <label data-admin-form-conditional hidden>授权方式<select class="v2-select" name="subjectMode"></select></label>
      ${picker().markup('senior', ['math'], 'hidden')}`;
  }

  function membershipFormFields(form) {
    const data = new FormData(form);
    const { subjectMode, ...fields } = Object.fromEntries(data);
    return { ...fields, ...(subjectMode === 'fixed' ? { allowed_subjects: data.getAll('allowed_subjects') }
      : subjectMode === 'selectable' ? { allowedSubject: 'selectable' } : {}) };
  }

  function bindPlanSelector(form, plans, { selectable = false, band = '' } = {}) {
    const select = form.elements.planCode;
    const days = form.elements.durationDays;
    const bandSelect = form.elements.allowedBand;
    const mode = form.elements.subjectMode;
    const fieldset = form.querySelector('[data-enrolled-picker]');
    picker().bind(form);
    function updateChoices() {
      const selected = plans.find(plan => planCode(plan) === select.value);
      const stage = selected?.trackBand === 'all' ? band || bandSelect.value : selected?.trackBand;
      fieldset.querySelector('[data-enrolled-options]').innerHTML = picker().choices(stage, ['math']);
      fieldset.hidden = fieldset.disabled = mode.value !== 'fixed' || mode.disabled;
    }
    function update() {
      const selected = plans.find(plan => planCode(plan) === select.value);
      if (days) {
        days.placeholder = selected?.defaultDays || '';
        days.closest('label').hidden = days.disabled = selected?.scopeType === 'free';
      }
      const paid = Boolean(selected && selected.scopeType !== 'free');
      bandSelect.closest('label').hidden = bandSelect.disabled = !paid || Boolean(band) || selected.trackBand !== 'all';
      mode.closest('label').hidden = mode.disabled = !paid;
      mode.innerHTML = options({ ...(selected?.scopeType === 'single_subject' ? {} : { all: '按套餐范围开通' }),
        ...(selectable ? { selectable: '由学员核销时自选' } : {}), fixed: '指定报名学科' });
      updateChoices();
    }
    select.addEventListener('change', update);
    bandSelect.addEventListener('change', updateChoices);
    mode.addEventListener('change', updateChoices);
    update();
  }

  function membershipPlanFields(plan) {
    const existing = Boolean(plan);
    const free = plan?.scopeType === 'free';
    return `${existing ? `<input type="hidden" name="planCode" value="${esc(planCode(plan))}">`
      : `<label>套餐编码<input class="v2-input" name="planCode" pattern="[a-z][a-z0-9_]{1,47}" maxlength="48" required></label>
        <label>适用学段<select class="v2-select" name="trackBand">${options(bands)}</select></label>
        <label>权益范围<select class="v2-select" name="scopeType">${Object.entries(scopes).map(([scope, label]) =>
          `<option value="${scope}"${scope === 'single_subject' ? ' selected' : ''}>${label}</option>`).join('')}</select></label>`}
      <label>套餐名称<input class="v2-input" name="title" maxlength="80" value="${esc(plan?.title)}" required></label>
      <label>权益说明<textarea class="v2-input" name="description" rows="2" maxlength="500">${esc(plan?.description)}</textarea></label>
      <label>权益明细（每行一项）<textarea class="v2-input" name="features" rows="4" maxlength="1200">${esc((plan?.features || []).join('\n'))}</textarea></label>
      <label>卡片标语（选填）<input class="v2-input" name="badgeText" maxlength="40" value="${esc(plan?.badgeText)}"></label>
      ${free ? '' : `<label data-admin-form-conditional>默认有效天数<input class="v2-input" name="defaultDays" type="number" min="1" max="1095" value="${Number(plan?.defaultDays || 90)}" required></label>
        <label data-admin-form-conditional>线上价格（元，选填）<input class="v2-input" name="price" type="number" min="0.01" max="1000000" step="0.01" value="${plan?.priceCents ? esc((plan.priceCents / 100).toFixed(2)) : ''}"></label>`}
      <label>展示顺序<input class="v2-input" name="sortOrder" type="number" min="0" max="10000" value="${Number(plan?.sortOrder ?? 100)}" required></label>
      <label><input type="checkbox" name="active"${plan?.active !== false ? ' checked' : ''}> 上架</label>`;
  }

  async function renderMembership(root, { notice = '', codes = [] } = {}) {
    if (!root || api().getSessionAuth()?.role !== 'admin') return;
    root.textContent = '正在读取会员等级…';
    let data;
    try { data = await membership(); }
    catch (error) { root.textContent = error.message || '暂时无法读取会员等级。'; return; }
    if (!root.isConnected) return;
    const plans = data.plans || [];
    const available = plans.filter(plan => plan.active);
    const labels = new Map(plans.flatMap(plan => [[plan.planId, plan.title], [planCode(plan), plan.title]]));
    const codeStatus = code => code.redeemed_at ? '已兑换' : code.revoked_at ? '已作废'
      : Date.parse(code.expires_at) <= Date.now() ? '已过期' : '待兑换';
    const openingStatus = { pending: '待办理', approved: '已开通', cancelled: '已关闭' };
    root.innerHTML = `<section class="workbench-card account-admin-tools">
      <div class="workbench-page-head"><h2>会员等级</h2><button type="button" class="v2-btn v2-btn-primary" data-add-membership-plan data-staff-icon="plus">+ 新增会员等级</button></div>
      <div class="workbench-table-wrap"><table class="workbench-table"><thead><tr><th>名称</th><th>学段</th><th>范围</th><th>有效天数</th><th>状态</th><th>操作</th></tr></thead>
        <tbody>${plans.map(plan => `<tr><th scope="row">${esc(plan.title)}<br><code>${esc(planCode(plan))}</code></th><td>${esc(bands[plan.trackBand] || plan.trackBand)}</td>
        <td>${esc(scopes[plan.scopeType] || plan.scopeType)}</td><td>${plan.defaultDays || '—'}</td><td>${plan.active ? '已上架' : '已下架'}</td>
        <td><button type="button" class="v2-btn v2-btn-sm" data-edit-membership-plan="${esc(planCode(plan))}" data-staff-icon="pencil" data-staff-tool>编辑</button></td></tr>`).join('')}</tbody></table></div>
      <h2>会员激活码</h2>${available.length ? `<form class="v2-filter-row" data-create-membership-code>
        <label>等级<select class="v2-select" name="planCode">${planOptions(available)}</select></label>
        ${subjectFields()}
        <label data-admin-form-conditional>有效天数<input class="v2-input" type="number" name="durationDays" min="1" max="1095" aria-label="有效天数，留空使用套餐默认值"></label>
        <label>数量<input class="v2-input" type="number" name="count" min="1" max="10" value="1" required></label>
        <label>指定学员账号（选填）<input class="v2-input" name="loginName" maxlength="48"></label>
        <button type="submit" class="v2-btn v2-btn-primary">生成激活码</button></form>` : '<p>暂无可生成激活码的会员等级。</p>'}
      <p role="status" class="membership-feedback" data-membership-notice>${esc(notice)}</p>
      ${codes.length ? `<label>本次生成的激活码<textarea readonly class="v2-input" rows="${Math.min(codes.length, 5)}">${esc(codes.join('\n'))}</textarea></label>` : ''}
      <ul class="membership-admin-list">${(data.codes || []).map(code => `<li><div><strong>尾号 ${esc(code.code_suffix)}</strong><small>
        ${[labels.get(code.plan_code || code.plan_id), code.allowed_subject === 'selectable' ? '核销时自选'
          : (code.allowed_subjects?.length ? code.allowed_subjects.map(key => subjects[key] || key).join('、') : subjects[code.allowed_subject]),
          codeStatus(code), code.redeemed_login || code.assigned_login].filter(Boolean).map(esc).join(' · ')}</small></div>
        ${codeStatus(code) === '待兑换' ? `<button class="v2-btn v2-btn-sm" type="button" data-revoke-membership-code="${esc(code.code_id)}" data-staff-icon="x" data-staff-tool data-staff-tone="danger">作废</button>` : ''}</li>`).join('') || '<li>暂无激活码。</li>'}</ul>
      <h2>待办理提醒与订单</h2><ul class="membership-admin-list">${(data.requests || []).map(order => `<li><div><strong>${esc(order.display_name)} · ${esc(order.login_name)}</strong><small>
        ${[labels.get(order.plan_code || order.plan_id), order.channel === 'online' ? '扫码支付' : '线下办理', openingStatus[order.status], formatDate(order.created_at)].filter(Boolean).map(esc).join(' · ')}</small></div>
        ${order.channel === 'offline' && order.status === 'pending' ? `<div><button class="v2-btn v2-btn-primary" type="button" data-staff-icon="check" data-opening="approved" data-order="${esc(order.request_id)}">确认开通</button>
        <button class="v2-btn" type="button" data-staff-icon="x" data-opening="cancelled" data-order="${esc(order.request_id)}">关闭申请</button></div>` : ''}</li>`).join('') || '<li>暂无办理申请。</li>'}</ul>
    </section>`;
    const feedback = root.querySelector('[data-membership-notice]');
    async function perform(button, path, payload, message) {
      button.disabled = true;
      try {
        const result = await membership(path, payload);
        if (root.isConnected) await renderMembership(root, { notice: message, codes: result.codes || codes });
      } catch (error) { feedback.textContent = error.message; }
      finally { button.disabled = false; }
    }
    function edit(plan) {
      const editor = dialog(plan ? '编辑会员等级' : '新增会员等级', membershipPlanFields(plan), '保存等级', async fields => {
        await membership('/plan', { planCode: fields.planCode, title: fields.title, description: fields.description,
          trackBand: fields.trackBand, scopeType: fields.scopeType, badgeText: fields.badgeText,
          defaultDays: Number(fields.defaultDays || 0), sortOrder: Number(fields.sortOrder), active: fields.active === 'on',
          priceCents: fields.price ? Math.round(Number(fields.price) * 100) : null,
          features: fields.features.split('\n').map(value => value.trim()).filter(Boolean) });
        if (root.isConnected) await renderMembership(root, { notice: '会员等级已保存。', codes });
      });
      const { scopeType, defaultDays, price } = editor.querySelector('form').elements;
      scopeType?.addEventListener('change', () => {
        for (const field of [defaultDays, price]) field.closest('label').hidden = field.disabled = scopeType.value === 'free';
      });
    }
    root.querySelector('[data-add-membership-plan]').onclick = () => edit();
    for (const button of root.querySelectorAll('[data-edit-membership-plan]')) {
      button.onclick = () => edit(plans.find(plan => planCode(plan) === button.dataset.editMembershipPlan));
    }
    const form = root.querySelector('[data-create-membership-code]');
    if (form) {
      bindPlanSelector(form, available, { selectable: true });
      form.onsubmit = event => {
        event.preventDefault();
        const fields = membershipFormFields(form);
        void perform(form.querySelector('[type=submit]'), '/codes', { ...fields, count: Number(fields.count),
          durationDays: fields.durationDays ? Number(fields.durationDays) : undefined }, '激活码已生成。');
      };
    }
    for (const button of root.querySelectorAll('[data-revoke-membership-code]')) {
      button.onclick = () => void perform(button, '/revoke', { codeId: button.dataset.revokeMembershipCode }, '激活码已作废。');
    }
    for (const button of root.querySelectorAll('[data-opening]')) {
      button.onclick = () => {
        const action = button.dataset.opening;
        if (action === 'approved' && !window.confirm('已核验该学员的线下办理凭证，确认开通套餐？')) return;
        void perform(button, '/opening', { requestId: button.dataset.order, action }, action === 'approved' ? '学员权益已开通。' : '申请已关闭。');
      };
    }
  }

  async function renderStudentMembership(root, student, notice = '') {
    if (!root || !student?.studentId || api().getSessionAuth()?.role !== 'admin') return;
    root.textContent = '正在读取学员权益…';
    let plans, subscriptions;
    try {
      [{ plans }, { subscriptions }] = await Promise.all([membership(), membership('/subscriptions?' +
        new URLSearchParams({ studentId: student.studentId }))]);
    } catch (error) { root.textContent = error.message || '暂时无法读取学员权益。'; return; }
    if (!root.isConnected) return;
    const available = paidPlans(plans).filter(plan => !student.gradeBand || plan.trackBand === 'all' || plan.trackBand === student.gradeBand);
    root.innerHTML = `<section class="workbench-card"><h3>${esc(student.displayName || student.displayAlias || student.studentId)}的会员权益</h3>
      <ul class="membership-admin-list">${subscriptions.map(subscription => `<li><div><strong>${esc(subscription.title)}</strong>
        <small>${[bands[subscription.allowedBand], subjects[subscription.allowedSubject], `有效至 ${formatDate(subscription.expiresAt)}`].filter(Boolean).map(esc).join(' · ')}</small></div>
        <button type="button" class="v2-btn v2-btn-sm" data-revoke-subscription="${esc(subscription.subscriptionId)}" data-staff-icon="x" data-staff-tool data-staff-tone="danger">撤销</button></li>`).join('') || '<li>当前为免费体验。</li>'}</ul>
      ${available.length ? `<form class="v2-filter-row" data-grant-membership>
        <label>会员等级<select class="v2-select" name="planCode">${planOptions(available)}</select></label>
        ${subjectFields()}
        <label data-admin-form-conditional>有效天数<input class="v2-input" name="durationDays" type="number" min="1" max="1095" aria-label="有效天数，留空使用套餐默认值"></label>
        ${subscriptions.length ? `<label>办理方式<select class="v2-select" name="replacesSubscriptionId"><option value="">叠加开通</option>${subscriptions.map(subscription =>
          `<option value="${esc(subscription.subscriptionId)}">调整 ${esc(subscription.title)}${subscription.allowedSubject ? ' · ' + esc(subjects[subscription.allowedSubject] || subscription.allowedSubject) : ''}</option>`).join('')}</select></label>` : ''}
        <button type="submit" class="v2-btn v2-btn-primary">保存会员权益</button></form>` : '<p>当前暂无该学段可授予的套餐。</p>'}
      ${parentLinkMarkup()}
      <p role="status" data-subscription-notice>${esc(notice)}</p></section>`;
    bindParentLink(root, student.studentId);
    const feedback = root.querySelector('[data-subscription-notice]');
    async function save(button, fields, message) {
      button.disabled = true;
      try {
        await membership('/grant', { studentId: student.studentId, ...fields });
        window.dispatchEvent?.(new Event('mrxu-workbench-update'));
        if (root.isConnected) await renderStudentMembership(root, student, message);
      } catch (error) { feedback.textContent = error.message; }
      finally { button.disabled = false; }
    }
    const form = root.querySelector('[data-grant-membership]');
    if (form) {
      bindPlanSelector(form, available, { band: student.gradeBand || (student.stage === 'art_culture' ? 'art' : student.stage) });
      form.onsubmit = event => {
        event.preventDefault();
        const fields = membershipFormFields(form);
        void save(form.querySelector('[type=submit]'), { ...fields, durationDays: fields.durationDays ? Number(fields.durationDays) : undefined }, '会员权益已保存。');
      };
    }
    for (const button of root.querySelectorAll('[data-revoke-subscription]')) {
      button.onclick = () => {
        if (window.confirm('确认撤销这一项会员权益？')) {
          void save(button, { planCode: 'free', replacesSubscriptionId: button.dataset.revokeSubscription }, '这项会员权益已撤销。');
        }
      };
    }
  }

  function openStudentMembership(student, opener) {
    const node = document.createElement('dialog');
    node.className = 'workbench-drawer';
    node.dataset.wyjDrawer = '';
    node.setAttribute('aria-label', '学员会员权益');
    node.innerHTML = `<header class="workbench-page-head"><h2>学员会员权益</h2>
      <button type="button" class="v2-btn" data-wyj-drawer-close data-staff-icon="x" data-staff-tool autofocus>关闭</button></header><div data-student-membership></div>`;
    document.body.append(node);
    node.addEventListener('close', () => node.remove(), { once: true });
    window.WYJMotion.openDrawer(node, opener);
    void renderStudentMembership(node.querySelector('[data-student-membership]'), student);
  }

  function enrollmentAccountFields(prefix, label) {
    return `<label>${label}姓名<input name="${prefix}DisplayName" class="v2-input" maxlength="50" required></label>
      <label>${label}登录账号<input name="${prefix}Username" class="v2-input" minlength="3" maxlength="48" autocomplete="off" required></label>
      <label>${label}手机号（选填）<input name="${prefix}Phone" type="tel" class="v2-input" maxlength="20"></label>
      <label>${label}初始密码<input name="${prefix}Password" type="password" class="v2-input" minlength="8" maxlength="128" autocomplete="new-password" required></label>`;
  }

  function renderEnrollment(root, onCreated) {
    if (!root || api().getSessionAuth()?.role !== 'admin') return;
    const placement = {
      junior: { junior_burst: '初中单科爆破', zhongkao_full: '中考冲刺全脱产' },
      senior: { senior_burst: '高中单科爆破', senior_full: '高中全脱产' },
      art: { art_full: '艺考文化课' }
    };
    root.innerHTML = `<section class="workbench-card"><h3>新增学员</h3><form class="account-form">
      ${enrollmentAccountFields('student', '学员')}
      <label>学段<select class="v2-select" name="gradeBand"><option value="senior">高中</option><option value="junior">初中</option><option value="art">艺考文化课</option></select></label>
      <label>教学类别<select class="v2-select" name="userScene"></select></label>
      ${picker().markup('senior')}
      <label><input type="checkbox" name="withParent"> 同时新增并绑定家长账号</label>
      <fieldset class="account-form" data-enrollment-parent hidden disabled><legend>家长资料</legend>${enrollmentAccountFields('parent', '家长')}</fieldset>
      <button type="submit" class="v2-btn v2-btn-primary">创建并进入定级</button><p role="status" data-enrollment-result></p>
    </form></section>`;
    const form = root.querySelector('form');
    const { gradeBand, userScene, withParent } = form.elements;
    picker().bind(form);
    const parentFields = root.querySelector('[data-enrollment-parent]');
    const button = form.querySelector('[type=submit]');
    const status = form.querySelector('[data-enrollment-result]');
    function updateSubject() {
      const selected = new FormData(form).getAll('allowed_subjects');
      form.querySelector('[data-enrolled-options]').innerHTML = picker().choices(gradeBand.value,
        selected.length ? selected : userScene.value.endsWith('_burst') ? ['math'] : []);
    }
    function updatePlacement() {
      userScene.innerHTML = options({ online_member: '自主提分检测', ...placement[gradeBand.value] });
      updateSubject();
    }
    withParent.onchange = () => { parentFields.disabled = parentFields.hidden = !withParent.checked; };
    gradeBand.onchange = updatePlacement;
    userScene.onchange = updateSubject;
    updatePlacement();
    form.onsubmit = async event => {
      event.preventDefault();
      if (button.disabled) return;
      const data = new FormData(form);
      const fields = Object.fromEntries(data);
      const account = prefix => ({ displayName: fields[prefix + 'DisplayName'], username: fields[prefix + 'Username'],
        phone: fields[prefix + 'Phone'], password: fields[prefix + 'Password'] });
      button.disabled = true;
      try {
        const result = await post('accounts/enroll', { gradeBand: fields.gradeBand, userScene: fields.userScene,
          subjectKeys: data.getAll('allowed_subjects'), student: account('student'),
          ...(fields.withParent ? { parent: account('parent') } : {}) });
        if (!root.isConnected) return;
        root.textContent = '';
        onCreated(result.student, result.parentUsername, fields.studentPassword);
      } catch (error) { status.textContent = error.message; }
      finally { button.disabled = false; }
    };
  }

  function dialog(title, fields, action, onSave) {
    const node = document.createElement('dialog');
    node.className = 'account-dialog';
    node.setAttribute('aria-label', title);
    node.innerHTML = `<header class="account-dialog-head"><h2>${esc(title)}</h2>
      <button type="button" class="account-dismiss" aria-label="关闭">×</button></header>
      <form class="account-form">${fields}<button type="submit" class="v2-btn v2-btn-primary">${action}</button></form><p class="account-feedback" role="status"></p>`;
    const form = node.querySelector('form');
    const submit = form.querySelector('button');
    node.querySelector('.account-dismiss').onclick = () => { if (!submit.disabled) node.close(); };
    node.addEventListener('cancel', event => { if (submit.disabled) event.preventDefault(); });
    node.addEventListener('close', () => node.remove(), { once: true });
    form.onsubmit = async event => {
      event.preventDefault();
      if (submit.disabled) return;
      submit.disabled = true;
      try {
        await onSave(Object.fromEntries(new FormData(form)));
        node.close();
      } catch (error) { node.querySelector('[role=status]').textContent = error.message; }
      finally { submit.disabled = false; }
    };
    document.body.append(node);
    node.showModal();
    return node;
  }

  function render(root, onProfileSaved) {
    const account = api().getSessionAuth();
    if (!root || account?.role !== 'admin') return;
    root.innerHTML = `<section class="workbench-card account-admin-tools">
      <div class="workbench-page-head"><h2>人员与家庭关系</h2>
        <div class="scene-actions"><button type="button" class="v2-btn v2-btn-primary" data-create-teacher data-staff-icon="plus">新增授课老师账号</button>
        <button type="button" class="v2-btn" data-change-admin-password data-staff-icon="key-round">修改管理员密码</button></div></div>
      <form class="v2-filter-row" data-account-search><input type="search" class="v2-input" name="query" placeholder="姓名、账号或手机号" aria-label="搜索账号">
        <select class="v2-select" name="role" aria-label="筛选角色"><option value="">全部角色</option>${options(roles)}</select>
        <button class="v2-btn" type="submit" data-staff-icon="search" data-staff-tool>搜索</button></form>
      <p class="account-feedback" data-admin-message role="status"></p>
      <div data-admin-account-rows class="workbench-table-wrap"></div>
      <button type="button" class="v2-btn" data-admin-account-more hidden>更多账号</button>
      <details class="workbench-card" data-account-assignments><summary>按学科分配授课老师</summary>
        <form class="v2-filter-row"><label>学生编号 <input class="v2-input" name="studentId" required></label>
          <label>老师编号 <input class="v2-input" name="teacherId" required></label>
          <label>学科 <select class="v2-select" name="subjectKey">${options(subjects)}</select></label>
          <button type="submit" class="v2-btn v2-btn-primary">保存派单</button></form>
        <div class="workbench-table-wrap" data-assignment-rows></div></details>
      <details class="workbench-card" data-account-audit><summary>关键操作审计</summary><div class="workbench-table-wrap" data-audit-rows></div></details>
      </section>`;
    let offset = 0;
    let accounts = [];
    let familyLinks = [];
    let sequence = 0;
    const form = root.querySelector('[data-account-search]');
    const message = root.querySelector('[data-admin-message]');
    const more = root.querySelector('[data-admin-account-more]');
    const table = root.querySelector('[data-admin-account-rows]');
    const assignment = root.querySelector('[data-account-assignments]');
    const audit = root.querySelector('[data-account-audit]');
    function describeLinks(row) {
      const associated = familyLinks.filter(link => link.parentId === id(row) || link.studentAccountId === id(row));
      return associated.length ? associated.map(link => esc(row.role === 'parent' ?
        link.studentName || link.studentId : link.parentName || link.parentId)).join('、') : '—';
    }

    async function load(append = false) {
      const request = ++sequence;
      more.disabled = true;
      try {
        const result = await get('accounts', { ...Object.fromEntries(new FormData(form)), offset: append ? offset : 0 });
        if (sequence !== request || !root.isConnected) return;
        const rows = result.accounts || result.users || [];
        accounts = append ? [...accounts, ...rows] : rows;
        familyLinks = append ? [...familyLinks, ...(result.links || [])] : result.links || [];
        offset = result.nextOffset ?? accounts.length;
        more.hidden = result.nextOffset == null && !result.hasMore;
        table.innerHTML = accounts.length ? `<table class="workbench-table"><thead><tr><th>姓名 / 编号</th><th>账号</th><th>角色</th><th>会员</th><th>家校绑定</th><th>家庭绑定码</th><th>状态与操作</th></tr></thead>
          <tbody>${accounts.map(row => `<tr>
            <th scope="row">${esc(row.displayName || row.username)}<br><code>${esc(row.studentId || id(row))}</code></th>
            <td>${esc(row.username || row.loginName)}${row.phone ? `<br>${esc(row.phone)}` : ''}</td><td>${esc(roles[row.role] || row.role)}</td>
            <td>${esc(memberships[row.membershipStatus] || '—')}</td><td>${describeLinks(row)}</td>
            <td data-account-family-code>${row.role === 'student' ? '未生成' : '—'}</td>
            <td>${row.role === 'admin' ? '主账号' : `<button type="button" class="v2-btn v2-btn-sm" data-account-status="${esc(id(row))}" data-staff-icon="${enabled(row) ? 'lock' : 'check'}" data-staff-tool data-staff-tone="${enabled(row) ? 'warning' : 'success'}">${enabled(row) ? '停用' : '启用'}</button>
              ${row.role === 'student' ? `<button type="button" class="v2-btn v2-btn-sm" data-account-membership="${esc(id(row))}" data-staff-icon="shield-check" data-staff-tool>会员权益</button>
                ${studentProfile()?.actions(id(row)) || ''}` : ''}
              <button type="button" class="v2-btn v2-btn-sm" data-account-reset="${esc(id(row))}" data-staff-icon="key-round" data-staff-tool>重置密码</button>`}</td></tr>`).join('')}</tbody></table>` : '<p>未找到账号。</p>';
        table.querySelectorAll('[data-account-family-code]').forEach((cell, index) => {
          if (accounts[index].role === 'student' && enabled(accounts[index])) family()?.renderRow(cell, accounts[index]);
          else if (accounts[index].role === 'student' && family()?.codeOf(accounts[index])) cell.textContent = family().codeOf(accounts[index]) + '（账号停用）';
        });
        studentProfile()?.bind(table, change => {
          onProfileSaved?.(change);
          void load();
        });
      } catch (error) {
        if (request === sequence) message.textContent = error.message;
      } finally {
        if (request === sequence) more.disabled = false;
      }
    }

    async function loadAssignments() {
      const target = assignment.querySelector('[data-assignment-rows]');
      try {
        const result = await get('assignments');
        const rows = result.assignments || [];
        target.innerHTML = rows.length ? `<table class="workbench-table"><thead><tr><th>学生</th><th>老师</th><th>学科</th><th>状态</th></tr></thead><tbody>${rows.map(row =>
          `<tr><td>${esc(row.studentName || row.studentId)}</td><td>${esc(row.teacherName || row.teacherId)}</td>
          <td>${esc(subjects[row.subjectKey] || row.subjectKey)}</td><td>${row.status === 'active' ? '授课中' : '已结束'}</td></tr>`).join('')}</tbody></table>` : '<p>尚无派单。</p>';
      } catch (error) { target.textContent = error.message; }
    }

    async function loadAudit() {
      const target = audit.querySelector('[data-audit-rows]');
      try {
        const result = await get('audit');
        const rows = result.audit || result.entries || result.records || result.events || [];
        target.innerHTML = rows.length ? `<table class="workbench-table"><thead><tr><th>时间</th><th>操作</th><th>操作者</th><th>对象</th></tr></thead><tbody>${rows.map(row => `<tr>
          <td>${esc(row.createdAt || row.occurredAt)}</td><td>${esc(row.action)}</td><td>${esc(row.actorName || row.actorId)}</td>
          <td>${esc(row.targetId || row.resourceId)}</td></tr>`).join('')}</tbody></table>` : '<p>暂无审计记录。</p>';
      } catch (error) { target.textContent = error.message; }
    }

    root.querySelector('[data-create-teacher]').onclick = () => dialog('新增授课老师账号',
      `<label>老师姓名<input class="v2-input" name="displayName" maxlength="50" required></label>
      <label>登录账号<input class="v2-input" name="username" minlength="3" maxlength="48" autocomplete="off" required></label>
      <label>手机号（选填）<input class="v2-input" name="phone" type="tel" maxlength="20"></label>
      ${password()}<label>任教学科<select class="v2-select" name="subjectKey">${options(subjects)}</select></label>`,
      '创建账号', async fields => {
        await post('accounts', { ...fields, role: 'teacher', subjectKeys: [fields.subjectKey] });
        message.textContent = '授课老师账号已创建。';
        await load();
      });
    root.querySelector('[data-change-admin-password]').onclick = () => dialog('修改管理员密码',
      `<label>当前密码<input class="v2-input" name="currentPassword" type="password" autocomplete="current-password" required></label>${password('newPassword', '新密码')}`,
      '修改密码', async fields => {
        await post('password', fields);
        window.MingshiV2App.toast('管理员密码已更新，请重新登录。', 'success');
        await window.MingshiV2App.signOut();
        window.MingshiV2App.openLogin();
      });
    table.onclick = async event => {
      const button = event.target.closest('[data-account-reset], [data-account-status], [data-account-membership]');
      if (!button) return;
      const row = accounts.find(item => id(item) === (button.dataset.accountReset || button.dataset.accountStatus || button.dataset.accountMembership));
      if (!row) return;
      if (button.hasAttribute('data-account-membership')) return openStudentMembership(row, button);
      if (button.hasAttribute('data-account-reset')) {
        return dialog('重置密码 · ' + row.displayName, password('newPassword', '新密码'), '重置密码', async fields => {
          await post('accounts/reset-password', { accountId: id(row), ...fields });
          message.textContent = '密码已重置。';
        });
      }
      button.disabled = true;
      try {
        await post('accounts/status', { accountId: id(row), status: enabled(row) ? 'disabled' : 'active' });
        await load();
      } catch (error) { message.textContent = error.message; }
      finally { button.disabled = false; }
    };
    form.onsubmit = event => { event.preventDefault(); void load(); };
    more.onclick = () => void load(true);
    assignment.ontoggle = () => { if (assignment.open) void loadAssignments(); };
    assignment.querySelector('form').onsubmit = async event => {
      event.preventDefault();
      const button = event.currentTarget.querySelector('button');
      button.disabled = true;
      try {
        await post('assignments', { ...Object.fromEntries(new FormData(event.currentTarget)), status: 'active' });
        message.textContent = '教学派单已保存。';
        await loadAssignments();
      } catch (error) { message.textContent = error.message; }
      finally { button.disabled = false; }
    };
    audit.ontoggle = () => { if (audit.open) void loadAudit(); };
    void load();
  }

  window.MingshiV2Modules = window.MingshiV2Modules || {};
  window.MingshiV2Modules.ModuleAdminAccounts = {
    render, renderMembership, renderStudentMembership, openStudentMembership, renderEnrollment, parentLinkMarkup, bindParentLink
  };
})();

