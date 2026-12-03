(() => {
  'use strict';

  const api = () => window.MingshiV2Api;
  const escape = value => api().escapeHtml(String(value ?? ''));
  const base = '/api/admin/students';
  const bands = { senior: '高中', art: '艺考文化课', junior: '初中' };
  const names = { cn: '语文', math: '数学', en: '英语', phys: '物理', chem: '化学', bio: '生物', hist: '历史', geo: '地理', politics: '政治' };
  const scopes = {
    senior: Object.keys(names), art: ['cn', 'math', 'en', 'hist', 'geo', 'politics'], junior: ['cn', 'math', 'en', 'phys', 'chem']
  };
  const modes = {
    senior: [['senior_burst', '高中单科爆破'], ['senior_full', '高中全脱产']],
    art: [['art_full', '艺考文化课全脱产']],
    junior: [['junior_burst', '初中单科爆破'], ['zhongkao_full', '中考冲刺全脱产']]
  };
  const option = (value, label) => `<option value="${escape(value)}">${escape(label)}</option>`;
  const formatExpiry = value => value ? new Intl.DateTimeFormat('zh-CN', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Shanghai'
  }).format(new Date(value)) : '免费体验';
  const post = (path, body) => api().requestJson(path, { method: 'POST', body });
  const message = (node, label, failed = false) => {
    node.textContent = label;
    node.dataset.failed = String(failed);
  };

  async function loadTeachers() {
    const teachers = [];
    let page;
    do {
      page = await api().requestJson(`/api/admin/accounts?role=teacher&offset=${teachers.length}`);
      teachers.push(...page.accounts);
    } while (page.hasMore && page.accounts.length);
    return teachers;
  }

  function credential(host, student, password, planTitle) {
    const labels = (student.allowedSubjects || []).map(key => names[key] || key).join('、');
    const permissions = [planTitle || student.planCode, labels].filter(Boolean).join(' · ');
    const expiry = formatExpiry(student.expiresAt);
    const wx = [
      `${student.displayName || '学员'}你好，考点消灯账号已开通。`,
      '登录网址 https://mrxu.uk/login', `登录账号 ${student.username}`, `初始密码 ${password}`,
      `已开通 ${permissions}`, `有效期至 ${expiry}`
    ].join('\n');
    host.innerHTML = `<section class="direct-grant-credential" aria-labelledby="directCredentialTitle">
      <h3 id="directCredentialTitle">学员登录凭证</h3>
      <dl><dt>登录网址</dt><dd><a href="https://mrxu.uk/login">https://mrxu.uk/login</a></dd>
      <dt>登录账号</dt><dd>${escape(student.username)}</dd><dt>初始密码</dt><dd class="direct-grant-password">${escape(password)}</dd>
      <dt>已开通权限与学科</dt><dd>${escape(permissions)}</dd><dt>有效期至</dt><dd>${escape(expiry)}</dd></dl>
      <button type="button" class="v2-btn v2-btn-primary" data-copy-direct>📋 一键复制发给学员/家长</button>
      <button type="button" class="v2-btn" data-dismiss-direct>关闭凭证</button>
      <p class="direct-grant-status" role="status"></p></section>`;
    host.querySelector('[data-copy-direct]').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(wx);
        message(host.querySelector('[role=status]'), '微信发号通知已复制。');
      } catch {
        const field = document.createElement('textarea');
        field.readOnly = true;
        field.value = wx;
        field.setAttribute('aria-label', '微信发号通知');
        host.querySelector('section').append(field);
        field.select();
      }
    });
    host.querySelector('[data-dismiss-direct]').addEventListener('click', () => host.replaceChildren());
    host.scrollIntoView({ block: 'nearest' });
  }

  function showEditor(host, student, mode, plans, reload) {
    const dialog = host.querySelector('[data-direct-editor]');
    const reset = mode === 'password';
    const selected = plans.find(plan => plan.planCode === student.planCode);
    dialog.innerHTML = `<form>
      <h3 id="directEditorTitle">${reset ? '重置密码' : '追加单科或续期'}</h3>
      <p>${escape(student.displayName)} · ${escape(student.username)}</p>
      ${reset ? '<label>新密码<input class="v2-input" name="password" type="password" required minlength="8" maxlength="128" autocomplete="new-password"></label>' : `
        <label>续期或新增学科<select class="v2-select" name="allowed_subjects" multiple size="5">
          ${(scopes[student.band] || []).map(key => option(key, names[key])).join('')}
        </select></label>
        <p class="direct-grant-note">留空延长当前授权，选择学科可追加开通或续期该科。</p>
        <label>有效天数<input class="v2-input" name="valid_days" type="number" min="1" max="1095" required value="${selected?.defaultDays || 90}"></label>`}
      <p class="direct-grant-status" role="status"></p>
      <div class="scene-actions"><button type="button" class="v2-btn" data-direct-cancel>取消</button>
      <button type="submit" class="v2-btn v2-btn-primary">${reset ? '重置密码' : '保存授权'}</button></div>
    </form>`;
    const form = dialog.querySelector('form');
    dialog.querySelector('[data-direct-cancel]').addEventListener('click', () => dialog.close());
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const data = new FormData(form);
      const button = form.querySelector('[type=submit]');
      button.disabled = true;
      try {
        if (reset) {
          await post('/api/admin/accounts/reset-password', { accountId: student.accountId, newPassword: data.get('password') });
          credential(host.querySelector('[data-direct-credential]'), student, data.get('password'), selected?.title);
        } else {
          const subjects = data.getAll('allowed_subjects');
          const singlePlan = plans.find(plan => plan.trackBand === student.band && plan.scopeType === 'single_subject');
          await post(`${base}/${encodeURIComponent(student.accountId)}/append-grant`, {
            ...(subjects.length && singlePlan ? { plan_code: singlePlan.planCode } : {}),
            allowed_subjects: subjects, valid_days: Number(data.get('valid_days'))
          });
        }
        dialog.close();
        reload();
      } catch (error) {
        message(form.querySelector('[role=status]'), error.message || '操作暂未完成，请重试。', true);
      } finally { button.disabled = false; }
    });
    dialog.addEventListener('close', () => dialog.replaceChildren(), { once: true });
    dialog.showModal();
  }

  function render(host) {
    host.innerHTML = `<section class="workbench-card direct-grant" aria-labelledby="directGrantTitle">
      <h2 id="directGrantTitle">⚡ 极速建档授权</h2>
      <form data-direct-create>
        <fieldset><legend>学员基础信息</legend><div class="direct-grant-grid">
          <label>学员姓名<input class="v2-input" name="student_name" required maxlength="50" autocomplete="off"></label>
          <label>登录账号或手机号<input class="v2-input" name="username" required minlength="3" maxlength="48" autocomplete="off"></label>
          <label>初始密码<input class="v2-input" name="password" type="password" required minlength="8" maxlength="128" autocomplete="new-password"></label>
          <label>学段<select class="v2-select" name="band">${Object.entries(bands).map(([key, label]) => option(key, label)).join('')}</select></label>
          <label>学习模式<select class="v2-select" name="study_mode"></select></label>
          <label>备注<input class="v2-input" name="remark" maxlength="300"></label>
        </div></fieldset>
        <fieldset><legend>套餐和学科</legend><div class="direct-grant-grid">
          <label>会员等级<select class="v2-select" name="plan_code" required><option value="">正在读取会员等级…</option></select></label>
          <label>有效天数<input class="v2-input" name="valid_days" type="number" min="0" max="1095" required></label>
          <label>当前分数<input class="v2-input" name="current_score" type="number" min="0" step="0.5" required></label>
          <label>目标分数<input class="v2-input" name="target_score" type="number" min="0.5" step="0.5" required></label>
          <label>首科授课老师<select class="v2-select" name="teacher_id"><option value="">暂不指派</option></select></label>
        </div><fieldset class="direct-grant-subjects"><legend>授权学科</legend><div data-direct-subjects></div></fieldset></fieldset>
        <p class="direct-grant-status" role="status" data-direct-status></p>
        <button type="submit" class="v2-btn v2-btn-primary direct-grant-submit" disabled>确认建档并立即生效授权</button>
      </form>
      <div data-direct-credential></div>
    </section>
    <section class="workbench-card direct-grant" aria-labelledby="directGrantListTitle">
      <h2 id="directGrantListTitle">已建档直通授权学员</h2>
      <form class="direct-grant-search" data-direct-search><label>搜索学员<input class="v2-input" name="q" type="search" maxlength="80" placeholder="姓名、账号或手机号"></label>
        <button class="v2-btn" type="submit">搜索</button></form>
      <p class="direct-grant-status" role="status" data-direct-list-status></p><div data-direct-rows></div>
      <button type="button" class="v2-btn" data-direct-more hidden>加载更多</button>
    </section><dialog class="account-dialog direct-grant-dialog" aria-labelledby="directEditorTitle" data-direct-editor></dialog>`;
    const form = host.querySelector('[data-direct-create]');
    const fields = form.elements;
    const status = host.querySelector('[data-direct-status]');
    const submit = form.querySelector('[type=submit]');
    const search = host.querySelector('[data-direct-search]');
    const rows = host.querySelector('[data-direct-rows]');
    const more = host.querySelector('[data-direct-more]');
    let plans = [];
    let teachers = [];
    let students = [];
    let query = '';
    let requestNumber = 0;

    function refreshTeachers() {
      const subject = new FormData(form).get('allowed_subjects');
      const previous = fields.teacher_id.value;
      fields.teacher_id.innerHTML = option('', '暂不指派') + teachers.filter(person => subject && person.active &&
        (!person.subjectKeys?.length || person.subjectKeys.includes(subject)))
        .map(person => option(person.accountId, `${person.displayName} · ${names[subject]}`)).join('');
      if ([...fields.teacher_id.options].some(item => item.value === previous)) fields.teacher_id.value = previous;
    }
    function updatePlan() {
      const plan = plans.find(item => item.planCode === fields.plan_code.value);
      submit.disabled = !plan;
      if (!plan) return;
      const single = plan.scopeType === 'single_subject';
      fields.valid_days.value = plan.defaultDays ?? plan.durationDays ?? 0;
      fields.valid_days.readOnly = plan.scopeType === 'free';
      form.querySelector('[data-direct-subjects]').innerHTML = scopes[fields.band.value].map(key =>
        `<label><input name="allowed_subjects" type="${single ? 'radio' : 'checkbox'}" value="${key}"${key === 'math' ? ' checked' : ''}> ${names[key]}</label>`
      ).join('');
      refreshTeachers();
    }
    function updateBand() {
      const band = fields.band.value;
      fields.study_mode.innerHTML = [...modes[band], ['online_member', '自主提分检测'], ['qbank_practice', '九维题库自主刷题']]
        .map(([value, label]) => option(value, label)).join('');
      const options = plans.filter(plan => plan.active && (plan.trackBand === 'all' || plan.trackBand === band));
      fields.plan_code.innerHTML = options.map(plan => option(plan.planCode, plan.title)).join('');
      const single = options.find(plan => plan.scopeType === 'single_subject');
      if (single) fields.plan_code.value = single.planCode;
      updatePlan();
    }
    async function list(append = false) {
      const number = ++requestNumber;
      const listStatus = host.querySelector('[data-direct-list-status]');
      const offset = append ? students.length : 0;
      more.disabled = true;
      message(listStatus, '正在读取学员…');
      try {
        const data = await api().requestJson(`${base}/direct-list?${new URLSearchParams({ q: query, offset })}`);
        if (!host.isConnected || number !== requestNumber) return;
        students = append ? [...students, ...data.students] : data.students;
        more.hidden = !data.hasMore;
        message(listStatus, students.length ? '' : '暂无符合条件的学员。');
        rows.innerHTML = students.length ? `<div class="workbench-table-wrap"><table class="workbench-table">
          <thead><tr><th>学员</th><th>学段</th><th>已开通权益</th><th>有效期至</th><th>操作</th></tr></thead>
          <tbody>${students.map(student => `<tr><td><strong>${escape(student.displayName)}</strong><br>${escape(student.username)}</td>
            <td>${escape(bands[student.band] || student.band)}</td><td>${escape((student.subscriptions?.length ? student.subscriptions.map(grant =>
            [grant.title || grant.planCode, names[grant.allowedSubject]].filter(Boolean).join(' · ')) : [(student.allowedSubjects || [])
            .map(key => names[key] || key).join('、')]).join('、') || '免费体验')}</td>
            <td>${escape(formatExpiry(student.expiresAt))}</td><td><button type="button" class="v2-btn v2-btn-sm" data-direct-extend="${escape(student.accountId)}">+ 追加单科/续期</button>
              <button type="button" class="v2-btn v2-btn-sm" data-direct-password="${escape(student.accountId)}">重置密码</button></td></tr>`).join('')}</tbody></table></div>` : '';
      } catch (error) {
        if (host.isConnected && number === requestNumber) message(listStatus, error.message || '暂时无法读取学员。', true);
      } finally { if (number === requestNumber) more.disabled = false; }
    }

    fields.band.addEventListener('change', updateBand);
    fields.plan_code.addEventListener('change', updatePlan);
    form.querySelector('[data-direct-subjects]').addEventListener('change', refreshTeachers);
    search.addEventListener('submit', event => { event.preventDefault(); query = new FormData(search).get('q').trim(); void list(); });
    more.addEventListener('click', () => void list(true));
    rows.addEventListener('click', event => {
      const control = event.target.closest('[data-direct-extend],[data-direct-password]');
      if (!control) return;
      const student = students.find(record => record.accountId === (control.dataset.directExtend || control.dataset.directPassword));
      if (student) showEditor(host, student, control.dataset.directPassword ? 'password' : 'grant', plans, list);
    });
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const data = new FormData(form);
      const input = Object.fromEntries(data);
      input.allowed_subjects = data.getAll('allowed_subjects');
      for (const key of ['valid_days', 'current_score', 'target_score']) input[key] = Number(input[key]);
      if (!input.allowed_subjects.length || input.current_score >= input.target_score) {
        message(status, '请选择授权学科，并填写高于当前分数的目标分数。', true);
        return;
      }
      submit.disabled = true;
      message(status, '正在建档并开通授权…');
      try {
        const { student } = await post(`${base}/direct-grant`, input);
        if (!host.isConnected) return;
        credential(host.querySelector('[data-direct-credential]'), student, input.password,
          plans.find(plan => plan.planCode === input.plan_code)?.title);
        form.reset();
        updateBand();
        message(status, '建档成功，学员可以立即登录。');
        void list();
      } catch (error) { message(status, error.message || '建档暂未完成，请重试。', true); }
      finally { submit.disabled = false; }
    });
    void api().requestJson('/api/v1/membership/admin').then(data => { plans = data.plans || []; updateBand(); })
      .catch(error => message(status, error.message || '会员等级暂时无法读取。', true));
    void loadTeachers().then(data => { teachers = data; refreshTeachers(); })
      .catch(() => { fields.teacher_id.options[0].textContent = '授课老师名单暂不可用'; });
    void list();
  }

  window.MingshiV2Modules = window.MingshiV2Modules || {};
  window.MingshiV2Modules.ModuleAdminDirectGrant = { render };
})();
