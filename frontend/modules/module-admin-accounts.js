(() => {
  'use strict';

  const api = () => window.MingshiV2Api;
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
  }

  function render(root) {
    const account = api().getSessionAuth();
    if (!root || account?.role !== 'admin') return;
    root.innerHTML = `<section class="workbench-card account-admin-tools">
      <div class="workbench-page-head"><h2>人员与家庭关系</h2>
        <div class="scene-actions"><button type="button" class="v2-btn v2-btn-primary" data-create-teacher>＋ 新增授课老师账号</button>
        <button type="button" class="v2-btn" data-change-admin-password>修改管理员密码</button></div></div>
      <form class="v2-filter-row" data-account-search><input type="search" class="v2-input" name="query" placeholder="姓名、账号或手机号" aria-label="搜索账号">
        <select class="v2-select" name="role" aria-label="筛选角色"><option value="">全部角色</option>${options(roles)}</select>
        <button class="v2-btn" type="submit">搜索</button></form>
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
        table.innerHTML = accounts.length ? `<table class="workbench-table"><thead><tr><th>姓名 / 编号</th><th>账号</th><th>角色</th><th>会员</th><th>家校绑定</th><th>状态与操作</th></tr></thead>
          <tbody>${accounts.map(row => `<tr>
            <th scope="row">${esc(row.displayName || row.username)}<br><code>${esc(row.studentId || id(row))}</code></th>
            <td>${esc(row.username || row.loginName)}${row.phone ? `<br>${esc(row.phone)}` : ''}</td><td>${esc(roles[row.role] || row.role)}</td>
            <td>${esc(memberships[row.membershipStatus] || '—')}</td><td>${describeLinks(row)}</td>
            <td>${row.role === 'admin' ? '主账号' : `<button type="button" class="v2-btn v2-btn-sm" data-account-status="${esc(id(row))}">${enabled(row) ? '停用' : '启用'}</button>
              <button type="button" class="v2-btn v2-btn-sm" data-account-reset="${esc(id(row))}">重置密码</button>`}</td></tr>`).join('')}</tbody></table>` : '<p>未找到账号。</p>';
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
      const button = event.target.closest('[data-account-reset], [data-account-status]');
      if (!button) return;
      const row = accounts.find(item => id(item) === (button.dataset.accountReset || button.dataset.accountStatus));
      if (!row) return;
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
  window.MingshiV2Modules.ModuleAdminAccounts = { render };
})();

