/* frontend/modules/module-admin-accounts.js */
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
    `<label>${label}<input name="${name}" class="v2-input" type="password" minlength="8" maxlength="128" autocomplete="new-password" required placeholder="至少 8 位，含英文字母和数字"></label>`;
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

  function ledgerState(){
    const owner=api().getSessionAuth()?.accountId||api().getSessionAuth()?.studentId;
    const key='mrxu.admin.ledger.'+owner;
    let state={};
    try{state=JSON.parse(sessionStorage.getItem(key))||{};}catch{}
    return {state,store:value=>{try{sessionStorage.setItem(key,JSON.stringify(value));}catch{}}};
  }

  async function renderMembership(root, optionsIn={}) {
    if (!root || api().getSessionAuth()?.role !== 'admin') return;
    const vault=ledgerState(),cached=vault.state;
    const current=api().getSessionAuth()?.accountId;
    const {notice='',codes=[],codeStatus=cached.codeStatus||'all',offset=cached.offset||0,
      suffix=cached.suffix||'',batch=cached.batch||'',owner=cached.owner||''}=optionsIn;
    let section=optionsIn.section||cached.section||'lookup';
    const filters={codeStatus,offset,suffix,batch,owner};
    const query=offset||codeStatus!=='all'||suffix||batch||owner?'?'+new URLSearchParams(filters):'';
    const visit=Symbol();root.ledgerRequest=visit;
    const active=()=>root.isConnected&&root.ledgerRequest===visit&&api().getSessionAuth()?.role==='admin'&&
      api().getSessionAuth()?.accountId===current;
    root.textContent = '正在读取会员等级…';
    let data;
    try {data=await membership(query);}
    catch (error) {
      if(!active())return;
      root.textContent=error.status===403?'当前账号无权查看激活码。':'读取台账失败，筛选已保留。';
      const retry=document.createElement('button');retry.type='button';retry.className='v2-btn';
      retry.textContent='重新读取';retry.onclick=()=>void renderMembership(root,{...optionsIn,...filters});
      root.append(retry);
      if(codes.length){const saved=document.createElement('textarea');saved.readOnly=true;saved.value=codes.join('\n');
        saved.setAttribute('aria-label','本次已生成的激活码');root.append(saved);}
      return;
    }
    if (!active()) return;
    const plans = data.plans || [];
    const available = plans.filter(plan => plan.active);
    const labels = new Map(plans.flatMap(plan => [[plan.planId, plan.title], [planCode(plan), plan.title]]));
    const states = { unused: '待兑换', used: '已兑换', revoked: '已作废', expired: '已过期' };
    const codeKinds = { plan: '学员套餐 · KDXD', family: '全家共享权益 · MX', access: '学员访问码 · MXU' };
    const scenes = { junior_burst: '初中单科爆破', senior_burst: '高中单科爆破', senior_full: '高中全脱产',
      art_full: '艺考生全脱产', zhongkao_full: '中考冲刺全脱产', online_member: '线上自主提分', qbank_practice: '九维题库刷题' };
    const openingStatus = { pending: '待办理', approved: '已开通', cancelled: '已关闭' };
    root.innerHTML = `<section class="workbench-card account-admin-tools">
      <nav class="membership-sections" aria-label="激活码和会员管理">
        <button type="button" data-code-view="lookup">查码与作废</button>
        <button type="button" data-code-view="issue">签发新码</button>
        <button type="button" data-code-view="plans">会员等级</button>
        <button type="button" data-code-view="orders">待办与订单</button></nav>
      <p role="status" class="membership-feedback" data-membership-notice>${esc(notice)}</p>
      <section data-code-area="plans">
      <div class="workbench-page-head"><h2>会员等级</h2><button type="button" class="v2-btn v2-btn-primary" data-add-membership-plan data-staff-icon="plus">+ 新增会员等级</button></div>
      <div class="workbench-table-wrap"><table class="workbench-table"><thead><tr><th>名称</th><th>学段</th><th>范围</th><th>有效天数</th><th>状态</th><th>操作</th></tr></thead>
        <tbody>${plans.map(plan => `<tr><th scope="row">${esc(plan.title)}<br><code>${esc(planCode(plan))}</code></th><td>${esc(bands[plan.trackBand] || plan.trackBand)}</td>
        <td>${esc(scopes[plan.scopeType] || plan.scopeType)}</td><td>${plan.defaultDays || '—'}</td><td>${plan.active ? '已上架' : '已下架'}</td>
        <td><button type="button" class="v2-btn v2-btn-sm" data-edit-membership-plan="${esc(planCode(plan))}" data-staff-icon="pencil" data-staff-tool>编辑</button></td></tr>`).join('')}</tbody></table></div>
      </section><section data-code-area="issue">
      <h2>签发新码</h2><form class="v2-filter-row" data-create-membership-code>
        <label>码类型<select class="v2-select" name="kind">${options(codeKinds)}</select></label>
        <fieldset class="v2-filter-row" data-issue="plan">
          <label>等级<select class="v2-select" name="planCode" required>${planOptions(available)}</select></label>
          ${subjectFields()}
          <label>指定学员账号（选填）<input class="v2-input" name="loginName" maxlength="48"></label>
        </fieldset>
        <fieldset class="v2-filter-row" data-issue="family" hidden disabled>
          <label>共享权益名称<select class="v2-select" name="planName">
            <option>学期靶向消灯卡</option><option>中高考冲刺全包卡</option></select></label>
          <small>家长或学生兑换后，同一家庭已绑定的账号共享权益。</small>
        </fieldset>
        <fieldset class="v2-filter-row" data-issue="access" hidden disabled>
          <label>教学类别<select name="userScene" class="v2-select">${options(scenes)}</select></label>
          <label>会员等级<select name="planLevel" class="v2-select"><option value="member">自主提分会员</option>
            <option value="camp_member">全脱产集训会员</option></select></label>
          <div data-access-subjects></div><small>首次使用访问码时创建独立学员档案。已有账号请使用学员套餐。</small>
        </fieldset>
        <label>批次备注（选填）<input class="v2-input" name="batchNote" maxlength="80" placeholder="例如，高三数学秋季班"></label>
        <label data-admin-form-conditional>有效天数<input class="v2-input" type="number" name="durationDays" min="1" max="1095" aria-label="有效天数，留空使用套餐默认值"></label>
        <label>数量<input class="v2-input" type="number" name="count" min="1" max="50" value="1" required></label>
        <button type="submit" class="v2-btn v2-btn-primary">生成激活码</button></form>
      ${codes.length ? `<label>本次生成的激活码<textarea readonly class="v2-input" rows="${Math.min(codes.length, 5)}">${esc(codes.join('\n'))}</textarea></label>` : ''}
      </section><section data-code-area="lookup">
      <h2>统一台账</h2>
      <form data-code-search class="staff-code-search" autocomplete="off">
        <label>激活码尾号<input class="v2-input" name="suffix" value="${esc(suffix)}" maxlength="6" pattern="[A-Za-z0-9]{1,6}" placeholder="末 1 至 6 位"></label>
        <label>批次<input class="v2-input" name="batch" maxlength="80" value="${esc(batch)}" placeholder="批次号、备注或签发日期"></label>
        <label>归属人<input name="owner" class="v2-input" maxlength="64" value="${esc(owner)}" placeholder="学员、领取账号或签发人"></label>
        <label>状态<select class="v2-select" name="codeStatus" data-ledger-status>
        ${options({ all: '全部状态', ...states })}</select></label>
        <button type="submit" class="v2-btn v2-btn-primary">查询台账</button>
        <button type="button" class="v2-btn" data-ledger-clear>清空查码条件</button>
      </form><p><small>旧版统一账号激活码与旧版学员访问码仅供查询。历史码没有批次号时，可按签发日期查找。</small></p>
      <ul class="membership-admin-list" data-code-ledger>${(data.codes || []).map(code => `<li><div>
        <strong>${esc(codeKinds[code.kind] || codeKinds.plan)} · 尾号 ${esc(code.code_suffix)}</strong><small>
        ${[code.plan_name || labels.get(code.plan_code || code.plan_id), scenes[code.allowed_band] || bands[code.allowed_band],
          code.allowed_subject === 'selectable' ? '核销时自选'
            : (code.allowed_subjects?.length ? code.allowed_subjects.map(key => subjects[key] || key).join('、') : subjects[code.allowed_subject]),
          code.duration_days && code.duration_days + ' 天', states[code.status],code.owner_name,
          code.redeemed_login||code.assigned_login||'暂未指定',code.issuer_name&&'签发人 '+code.issuer_name,
          formatDate(code.created_at), code.batch_id&&'批次 '+code.batch_id,code.batch_label||code.batch_note].filter(Boolean).map(esc).join(' · ')}</small></div>
        ${code.readOnly ? '<small>旧版只读</small>' : code.status === 'unused' ? `<button class="v2-btn v2-btn-sm" type="button" data-revoke-membership-code="${esc(code.code_id)}" data-staff-icon="x" data-staff-tool data-staff-tone="danger">作废</button>` : ''}</li>`).join('') || (query?'<li>没有符合全部条件的激活码。</li>':'<li>暂无激活码。</li>')}</ul>
      <div class="v2-filter-row">${offset ? '<button type="button" class="v2-btn" data-ledger-previous>上一页</button>' : ''}
        ${data.hasMore ? '<button type="button" class="v2-btn" data-ledger-next>下一页</button>' : ''}</div>
      </section><section data-code-area="orders"><h2>待办理提醒与订单</h2><ul class="membership-admin-list">${(data.requests || []).map(order => `<li><div><strong>${esc(order.display_name)} · ${esc(order.login_name)}</strong><small>
        ${[labels.get(order.plan_code || order.plan_id), order.channel === 'online' ? '扫码支付' : '线下办理', openingStatus[order.status], formatDate(order.created_at)].filter(Boolean).map(esc).join(' · ')}</small></div>
        ${order.channel === 'offline' && order.status === 'pending' ? `<div><button class="v2-btn v2-btn-primary" type="button" data-staff-icon="check" data-opening="approved" data-order="${esc(order.request_id)}">确认开通</button>
        <button class="v2-btn" type="button" data-staff-icon="x" data-opening="cancelled" data-order="${esc(order.request_id)}">关闭申请</button></div>` : ''}</li>`).join('') || '<li>暂无办理申请。</li>'}</ul>
    </section></section>`;
    const feedback = root.querySelector('[data-membership-notice]');
    const choose=key=>{
      section=['lookup','issue','plans','orders'].includes(key)?key:'lookup';
      for(const area of root.querySelectorAll('[data-code-area]'))area.hidden=area.dataset.codeArea!==section;
      for(const button of root.querySelectorAll('[data-code-view]'))button.setAttribute('aria-pressed',String(button.dataset.codeView===section));
      vault.store({...filters,section});
    };
    for(const button of root.querySelectorAll('[data-code-view]'))button.onclick=()=>choose(button.dataset.codeView);
    choose(section);
    const filter = root.querySelector('[data-ledger-status]');
    filter.value = codeStatus;
    const searchForm=root.querySelector('[data-code-search]');
    const search=()=>{
      const fields=Object.fromEntries(new FormData(searchForm));
      for(const name of ['suffix','batch','owner'])fields[name]=fields[name].trim();
      if(/(?:KDXD|MXU|MX)-[a-z0-9]{4}/i.test(fields.batch+fields.owner)){
        feedback.textContent='请勿输入完整激活码。';return;
      }
      void renderMembership(root,{...fields,section:'lookup',offset:0,codes});
    };
    searchForm.onsubmit=event=>{event.preventDefault();search();};
    filter.onchange=()=>searchForm.requestSubmit();
    root.querySelector('[data-ledger-clear]').onclick=async()=>{
      if(!await window.MrxuDialogs.ask({title:'清空查码条件？',accept:'清空条件',destructive:true,
        detail:'恢复全部激活码和第一页。不会作废任何激活码。'})||!active())return;
      void renderMembership(root,{codeStatus:'all',suffix:'',batch:'',owner:'',offset:0,section:'lookup',codes});
    };
    root.querySelector('[data-ledger-previous]')?.addEventListener('click', () => renderMembership(root,
      { codeStatus, offset: Math.max(0, offset - 80), codes }));
    root.querySelector('[data-ledger-next]')?.addEventListener('click', () => renderMembership(root,
      { codeStatus, offset: offset + 80, codes }));
    async function perform(button, path, payload, message) {
      button.disabled = true;
      try {
        const result = await membership(path, payload);
        if (root.isConnected) await renderMembership(root, {
          notice: message+(result.batchId?' 批次 '+result.batchId+'，完整激活码仅本次显示。':''), section,codes: result.codes || (path === '/revoke' ? [] : codes),
          ...(path === '/codes' ? {} : { codeStatus, offset })
        });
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
      const { kind, planCode: plan, durationDays, userScene } = form.elements;
      const updateAccess = () => {
        const scene = userScene.value;
        const band = ['junior_burst','zhongkao_full'].includes(scene) ? 'junior' : scene === 'art_full' ? 'art' : 'senior';
        form.querySelector('[data-access-subjects]').innerHTML = picker().markup(band, scene.endsWith('_burst') ? ['math'] : []);
      };
      userScene.onchange = updateAccess;
      kind.onchange = () => {
        for (const group of form.querySelectorAll('[data-issue]')) group.hidden = group.disabled = group.dataset.issue !== kind.value;
        if (kind.value === 'plan') plan.dispatchEvent(new Event('change'));
        else {
          durationDays.disabled = durationDays.closest('label').hidden = false;
          durationDays.placeholder = '90';
          if (kind.value === 'access') updateAccess();
        }
      };
      if (!available.length) { kind.value = 'access'; kind.onchange(); }
      form.onsubmit = event => {
        event.preventDefault();
        const fields = membershipFormFields(form);
        if (kind.value === 'access') fields.subjectKeys = new FormData(form).getAll('allowed_subjects');
        void perform(form.querySelector('[type=submit]'), '/codes', { ...fields, count: Number(fields.count),
          durationDays: fields.durationDays ? Number(fields.durationDays) : undefined }, '激活码已生成。');
      };
    }
    for (const button of root.querySelectorAll('[data-revoke-membership-code]')) {
      button.onclick = async () => {
        const codeId = button.dataset.revokeMembershipCode;
        if (!await window.MrxuDialogs.revokeCode(button.closest('li').querySelector('strong').textContent + '（编号 ' + codeId + '）') ||
            !button.isConnected) return;
        await perform(button, '/revoke', { codeId }, '激活码已作废。');
      };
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
      form.onsubmit = async event => {
        event.preventDefault();
        const fields = membershipFormFields(form);
        const current = subscriptions.find(entry => entry.subscriptionId === fields.replacesSubscriptionId);
        if (current) {
          const next = available.find(plan => planCode(plan) === fields.planCode);
          if (!await window.MrxuDialogs.ask({ destructive: true, title: '替换现有会员权益？',
            detail: (student.displayName || student.displayAlias || student.studentId) + ' 的“' + current.title +
              '”（有效至 ' + formatDate(current.expiresAt) + '）将立即失效，改为“' + (next?.title || fields.planCode) +
              '”。如需保留原权益，请取消并选择叠加开通。',
            accept: '替换权益' }) || !form.isConnected) return;
        }
        void save(form.querySelector('[type=submit]'), { ...fields, durationDays: fields.durationDays ? Number(fields.durationDays) : undefined }, '会员权益已保存。');
      };
    }
    for (const button of root.querySelectorAll('[data-revoke-subscription]')) {
      button.onclick = async () => {
        const item = subscriptions.find(entry => entry.subscriptionId === button.dataset.revokeSubscription);
        if (item && await window.MrxuDialogs.ask({ destructive: true, title: '撤销会员权益？',
          detail: (student.displayName || student.displayAlias || student.studentId) + ' 的“' + item.title +
            '”（有效至 ' + formatDate(item.expiresAt) + '）将立即失效，其他订阅不受影响。',
          accept: '撤销权益' }) && button.isConnected) {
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
      <label>${label}初始密码<input name="${prefix}Password" type="password" class="v2-input" minlength="8" maxlength="128" autocomplete="new-password" required placeholder="至少 8 位，含英文字母和数字"></label>`;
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

  function generatedPassword() {
    // Rejection sampling keeps all characters equally likely.
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@%+-_';
    for (;;) {
      const value = Array.from(crypto.getRandomValues(new Uint8Array(40)))
        .filter(n => n < 256 - 256 % alphabet.length).slice(0, 20)
        .map(n => alphabet[n % alphabet.length]).join('');
      if (value.length === 20 && /[A-Z]/.test(value) && /[a-z]/.test(value) && /\d/.test(value) && /[^\w]/.test(value)) return value;
    }
  }

  function openPassword(target = null) {
    const account = api().getSessionAuth();
    if (account?.role !== 'admin') return;
    if (!account.accountId || account.accountId === 'admin' || api().getAdminAccessCode?.()) {
      window.MingshiV2App.toast('访问码没有个人密码，请先退出并用管理员账号和密码登录。', 'warn');
      return;
    }
    const self = !target;
    const owner = target || account;
    const label = (owner.displayName || roles[owner.role] || '学员') + '（' + (owner.username || owner.loginName || id(owner)) + '）';
    const title = self ? '修改管理员密码' : '修改/重置密码';
    const node = document.createElement('dialog');
    node.className = 'account-dialog account-password no-print';
    node.setAttribute('aria-label', title);
    const field = (name, caption) => `<div class="password-field">
      <label for="ap-${name}">${caption}</label><div>
      <input id="ap-${name}" class="v2-input" name="${name}" type="password" required
        ${name === 'currentPassword' ? 'autocomplete="current-password" maxlength="256"' : 'autocomplete="new-password" minlength="8" maxlength="128"'}>
      <button type="button" class="v2-btn" data-reveal="${caption}" aria-label="显示${caption}">显示</button></div></div>`;
    node.innerHTML = `<header class="account-dialog-head"><h2>${title}</h2>
      <button class="account-dismiss" type="button" aria-label="关闭">×</button></header>
      <p class="password-owner">${esc(label)}</p>
      <form class="account-form">
        ${self ? field('currentPassword', '当前原密码') : ''}
        ${field('newPassword', '新密码')}
        <small>8–128 位，须含英文字母和数字，最多 256 字节。</small>
        ${self ? field('confirmPassword', '确认新密码') : '<button type="button" class="v2-btn" data-generate>一键生成高强度随机密码</button>'}
        <button type="submit" class="v2-btn v2-btn-primary">${self ? '修改密码' : '重置密码'}</button>
      </form><div data-receipt hidden></div><p class="account-feedback" role="status" aria-live="polite"></p>`;
    const form = node.querySelector('form');
    const feedback = node.querySelector('[role=status]');
    const submit = form.querySelector('[type=submit]');
    const receipt = node.querySelector('[data-receipt]');
    const close = () => { if (!submit.disabled) node.close(); };
    node.querySelector('.account-dismiss').onclick = close;
    node.addEventListener('cancel', e => { if (submit.disabled) e.preventDefault(); });
    node.addEventListener('close', () => {
      form.reset();
      receipt.replaceChildren();
      node.remove();
      window.removeEventListener('pagehide', clear);
    }, { once: true });
    function clear() { form.reset(); receipt.replaceChildren(); node.close(); }
    window.addEventListener('pagehide', clear);
    function reveal(button, visible) {
      button.previousElementSibling.type = visible ? 'text' : 'password';
      button.textContent = visible ? '隐藏' : '显示';
      button.setAttribute('aria-label', button.textContent + button.dataset.reveal);
    }
    for (const button of form.querySelectorAll('[data-reveal]')) {
      button.onclick = () => reveal(button, button.previousElementSibling.type === 'password');
    }
    form.querySelector('[data-generate]')?.addEventListener('click', () => {
      const input = form.elements.newPassword;
      input.value = generatedPassword();
      input.setCustomValidity('');
      reveal(input.nextElementSibling, true);
      feedback.textContent = '已生成 20 位随机密码，确认提交后生效。';
    });
    form.onsubmit = async event => {
      event.preventDefault();
      if (submit.disabled) return;
      const fields = Object.fromEntries(new FormData(form));
      if (self && fields.newPassword !== fields.confirmPassword) {
        feedback.textContent = '两次输入的新密码不一致。';
        form.elements.confirmPassword.focus();
        return;
      }
      if (self && fields.currentPassword === fields.newPassword) {
        feedback.textContent = '新密码不能与原密码相同。';
        return;
      }
      submit.disabled = true;
      feedback.textContent = '';
      try {
        const detail = label + (self ? ' 的其他设备将退出登录，本设备继续登录。' : ' 的旧密码和现有登录会话将立即失效。');
        if (!await window.MrxuDialogs.ask({ title: title + '？', detail,
          accept: self ? '确认修改密码' : '重置密码', destructive: true }) || !node.open) return;
        if (api().getSessionAuth()?.accountId !== account.accountId) throw new Error('当前账号已变更，请重新登录。');
        if (self) await post('password', fields);
        else await post('accounts/reset-password', { accountId: id(owner), newPassword: fields.newPassword });
        if (!node.open) return;
        form.reset();
        form.remove();
        receipt.hidden = false;
        receipt.innerHTML = `<h3>${self ? '管理员密码已修改' : '密码已重置'}</h3>
          <p>${self ? '本设备已保持登录，其他设备需用新密码登录。' : '原密码和旧会话已失效。请安全转交新密码，关闭后将不再显示。'}</p>
          ${self ? '' : '<input class="v2-input" aria-label="新密码回执" readonly autocomplete="off"><button type="button" class="v2-btn v2-btn-primary" data-copy-password>一键复制新密码</button>'}
          <button type="button" class="v2-btn" data-done>完成</button>`;
        if (!self) {
          const input = receipt.querySelector('input');
          input.value = fields.newPassword;
          receipt.querySelector('[data-copy-password]').onclick = async () => {
            try {
              await navigator.clipboard.writeText(input.value);
              feedback.textContent = '新密码已复制。';
            } catch {
              input.focus();
              input.select();
              feedback.textContent = '请手动复制已选中的新密码。';
            }
          };
        }
        receipt.querySelector('[data-done]').onclick = close;
        receipt.querySelector('button').focus();
      } catch (error) {
        feedback.textContent = error.message || '暂时无法修改，请稍后重试。';
      } finally { submit.disabled = false; }
    };
    document.body.append(node);
    node.showModal();
    form.querySelector('input').focus();
  }

  function bindPlacement(panel,reload,target) {
    const form=panel.querySelector('[data-person-picker]'),fields=form.elements;
    const status=form.querySelector('[data-placement-status]');
    const impact=form.querySelector('[data-placement-impact]');
    const pending={},timers={};
    const available={student:[],teacher:[]};
    let sequence=0,state=null,started=false;
    if(target?.subjectKey&&Object.hasOwn(subjects,target.subjectKey))fields.subjectKey.value=target.subjectKey;
    const input=role=>form.querySelector('[data-person-search="'+role+'"]');
    const label=(r,role)=>[r.displayName,r.username,'尾号 '+String(role==='student'?r.studentId:r.accountId).slice(-6),
      role==='teacher'?(r.subjectKeys?.length?r.subjectKeys.map(k=>subjects[k]||k).join('、'):'不限科目'):bands[r.gradeBand]||'学段待定'].join(' · ');
    const selected=role=>available[role].find(p=>p.accountId===fields[role+'Id'].value);
    function description(role) {
      const person=selected(role);
      const p=form.querySelector('[data-person-detail="'+role+'"]');
      if(!person){p.textContent='';return;}
      p.textContent=label(person,role)+'。当前 '+Number(person.assignmentCount||0)+' 项派师，未来 7 天已约 '+
        Number(person.weekLoad||0)+' 节。可用时段　'+(person.availability||'未设置，预约前核对');
    }
    const details=r=>[r.date,String(Math.floor(r.start/60)).padStart(2,'0')+':'+String(r.start%60).padStart(2,'0'),
      r.teacherName,r.lessonId||r.taskId].join(' · ');
    async function inspect() {
      const turn=++sequence;
      state=null;impact.textContent='';
      for(const role of ['teacher','student'])description(role);
      const payload={subjectKey:fields.subjectKey.value,studentId:fields.studentId.value,teacherId:fields.teacherId.value};
      if(!payload.studentId||!payload.teacherId)return;
      try{
        const value=await get('assignments/impact',payload);
        if(turn!==sequence||!form.isConnected)return;
        const names=value.assignments.map(r=>r.teacherName+' · '+r.teacherId.slice(-5)).join('，');
        impact.innerHTML=`<p>${names?'该科已有任教老师　'+esc(names):'该科暂无其他任教老师。'}</p>
          ${fields.action.value==='replace'?`<strong>换师涉及 ${value.affected.length} 节待上课，原时段将释放，课次回到待约。</strong>
            <ul>${value.affected.map(row=>`<li>${esc(details(row))}</li>`).join('')}</ul>`:''}`;
        state={...value,payload};
      }catch{
        if(turn===sequence)impact.textContent='预约影响暂时无法核对，请重新选择人员。';
      }
    }
    async function list(role,query=''){
      const version=pending[role]=(pending[role]||0)+1;
      ++sequence;
      const field=fields[role+'Id'],old=field.value;
      field.disabled=true;field.replaceChildren(new Option('正在读取…',''));state=null;
      try{
        const {accounts,hasMore}=await get('accounts',{role,query,schedule:1,offset:0,
          ...(role==='teacher'?{teaches:fields.subjectKey.value}:{})});
        if(version!==pending[role]||!field.isConnected)return;
        const rows=available[role]=(accounts||[]).filter(p=>enabled(p)&&(role!=='teacher'||!p.subjectKeys?.length||p.subjectKeys.includes(fields.subjectKey.value)));
        field.replaceChildren(new Option(rows.length?'选择人员'+(hasMore?'（请搜索以缩小范围）':''):'没有匹配的在用账号',''),
          ...rows.map(p=>new Option(label(p,role),p.accountId)));
        const previous=rows.find(r=>old?r.accountId===old:target?.studentId&&role==='student'&&[r.studentId,r.accountId].includes(target.studentId));
        if(previous)field.value=previous.accountId;
        await inspect();
      }catch{if(version===pending[role])field.replaceChildren(new Option('读取失败，请重新搜索',''));}
      finally{if(version===pending[role])field.disabled=false;}
    }
    for(const role of ['student','teacher']){
      input(role).oninput=()=>{
        clearTimeout(timers[role]);pending[role]=(pending[role]||0)+1;state=null;++sequence;
        fields[role+'Id'].replaceChildren();impact.replaceChildren();
        timers[role]=setTimeout(()=>list(role,input(role).value.trim()),180);
      };
      fields[role+'Id'].onchange=inspect;
    }
    fields.subjectKey.onchange=()=>list('teacher',input('teacher').value.trim());
    fields.action.onchange=inspect;
    const start=()=>{
      if(!started){
        started=true;
        void list('student',target?.studentId||'');void list('teacher');
      }
      void reload();
    };
    panel.ontoggle=()=>{if(panel.open)start();};
    if(target){panel.open=true;panel.scrollIntoView({block:'start'});}
    form.onsubmit=async e=>{
      e.preventDefault();
      const button=form.querySelector('button[type=submit]');
      if(button.disabled)return;
      button.disabled=true;
      try{
        if(!state)await inspect();
        if(!state||!form.isConnected){status.textContent='请先选择两位有效人员并核对受影响课程。';return;}
        const {payload,version,affected,assignments}=state;
        const replace=fields.action.value==='replace';
        if(replace&&assignments.length){
          const pair=selected('student').displayName+' · '+state.studentId+'，'+subjects[payload.subjectKey]+'改由'+selected('teacher').displayName+'授课。';
          if(!await window.MrxuDialogs.ask({title:'确认更换授课老师？',accept:'确认换师',
            detail:pair+'原老师的有效分配将结束。以下 '+affected.length+' 节待上课需重新预约。\n'+affected.map(details).join('\n'),destructive:true}))return;
          if(!form.isConnected||state?.version!==version)return;
        }
        await post('assignments',{...payload,status:'active',replace,version,confirmed:replace});
        status.textContent='派师已保存。排课站正式课表可刷新核对。';
        await reload();await inspect();
      }catch(error){status.textContent=error.message||'派师未保存，请重试。';}
      finally{button.disabled=false;}
    };
  }

  function render(root, onProfileSaved, placementTarget) {
    const account = api().getSessionAuth();
    if (!root || account?.role !== 'admin') return;
    root.innerHTML = `<section class="workbench-card account-admin-tools">
      <div class="workbench-page-head"><h2>账号与安全 · 人员与家庭关系</h2>
        <div class="scene-actions"><button type="button" class="v2-btn v2-btn-primary" data-create-teacher data-staff-icon="plus">新增授课老师账号</button>
        <button type="button" class="v2-btn" data-change-admin-password data-staff-icon="key-round">修改管理员密码</button></div></div>
      <form class="v2-filter-row" data-account-search><input type="search" class="v2-input" name="query" placeholder="姓名、账号或手机号" aria-label="搜索账号">
        <select class="v2-select" name="role" aria-label="筛选角色"><option value="">全部角色</option>${options(roles)}</select>
        <button class="v2-btn" type="submit" data-staff-icon="search" data-staff-tool>搜索</button></form>
      <p class="account-feedback" data-admin-message role="status"></p>
      <div data-admin-account-rows class="workbench-table-wrap"></div>
      <button type="button" class="v2-btn" data-admin-account-more hidden>更多账号</button>
      <details class="workbench-card" data-account-assignments><summary>按学科分配授课老师</summary>
        <form data-person-picker>
          <div class="role-account-fields">
          <label>学科 <select class="v2-select" name="subjectKey">${options(subjects)}</select></label>
          <label>派师方式<select class="v2-select" name="action"><option value="add">新增任教关系</option><option value="replace">更换本科学员的老师</option></select></label></div>
          ${['student','teacher'].map(role=>`<fieldset><legend>${role==='teacher'?'授课老师':'学员'}</legend>
            <label>按姓名、账号或尾号搜索<input type="search" class="v2-input" data-person-search="${role}" autocomplete="off"></label>
            <label>选择${role==='teacher'?'授课老师':'学员'}<select class="v2-select" name="${role}Id" required></select></label>
            <p data-person-detail="${role}"></p></fieldset>`).join('')}
          <section data-placement-impact></section><button type="submit" class="v2-btn v2-btn-primary">保存派单</button>
          <p data-placement-status role="status"></p></form>
        <div class="workbench-table-wrap" data-assignment-rows></div></details>
      <details class="workbench-card" data-account-audit><summary>关键操作审计</summary><div class="workbench-table-wrap" data-audit-rows></div></details>
      </section>`;
    let offset = 0;
    let accounts = [];
    let familyLinks = [];
    let sequence = 0;
    const form = root.querySelector('[data-account-search]');
    const searchKey='mrxu.admin.people.'+(account.accountId||account.studentId);
    try{
      const saved=JSON.parse(sessionStorage.getItem(searchKey));
      if(saved&&typeof saved.query==='string'&&saved.query.length<=120){
        form.elements.query.value=saved.query;
        if(Object.hasOwn(roles,saved.role))form.elements.role.value=saved.role;
      }
    }catch{}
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
            <td>${row.role === 'admin' ? (id(row) === account.accountId ? '当前账号' : row.canResetPassword ? `<button type="button" class="v2-btn v2-btn-sm" data-account-reset="${esc(id(row))}">修改/重置密码</button>` : '受保护的管理员') : `<button type="button" class="v2-btn v2-btn-sm" data-account-status="${esc(id(row))}" data-staff-icon="${enabled(row) ? 'lock' : 'check'}" data-staff-tool data-staff-tone="${enabled(row) ? 'warning' : 'success'}">${enabled(row) ? '停用' : '启用'}</button>
              ${row.role === 'student' ? `<button type="button" class="v2-btn v2-btn-sm" data-account-membership="${esc(id(row))}" data-staff-icon="shield-check" data-staff-tool>会员权益</button>
                ${studentProfile()?.actions(id(row)) || ''}` : ''}
              <button type="button" class="v2-btn v2-btn-sm" data-account-reset="${esc(id(row))}" data-staff-icon="key-round">修改/重置密码</button>`}</td></tr>`).join('')}</tbody></table>` : '<p>未找到账号。</p>';
        const headings = Array.from(table.querySelectorAll('thead th'), th => th.textContent);
        for (const control of table.querySelectorAll('[data-account-status]')) {
          if (!enabled(accounts.find(a=>id(a)===control.dataset.accountStatus))) continue;
          const cell=control.closest('td');
          let zone=cell.querySelector('.account-risk-zone');
          if (!zone) {
            zone=document.createElement('details');zone.className='account-risk-zone';
            zone.innerHTML='<summary>高危操作</summary>';cell.append(zone);
          }
          zone.append(control);
          cell.append(zone);
        }
        table.querySelectorAll('tbody td').forEach(cell => { cell.dataset.label = headings[cell.cellIndex]; });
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
    root.querySelector('[data-change-admin-password]').onclick = () => openPassword();
    table.onclick = async event => {
      const button = event.target.closest('[data-account-reset], [data-account-status], [data-account-membership]');
      if (!button) return;
      const row = accounts.find(item => id(item) === (button.dataset.accountReset || button.dataset.accountStatus || button.dataset.accountMembership));
      if (!row) return;
      if (button.hasAttribute('data-account-membership')) return openStudentMembership(row, button);
      if (button.hasAttribute('data-account-reset')) {
        return openPassword(row);
      }
      const disable = enabled(row);
      let verification;
      if (disable) {
        const name=row.displayName || row.username || row.loginName || id(row);
        let data;
        button.disabled=true;
        try {data=await get('accounts/affected',{accountId:id(row)});}
        catch {message.textContent='暂时无法核对受影响课次，请重试。';return;}
        finally {button.disabled=false;}
        if (!button.isConnected) return;
        const clock=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
        verification=await window.MrxuDialogs.confirmAccount({
          name,identifier:row.studentId || id(row),accept: '停用账号', destructive: true,
          detail:`${name}（${row.username || row.loginName || id(row)}）的现有登录会话将失效，未上预约将释放。重新启用前无法登录。`,
          impact:(data.rows||[]).map(s=>[s.date,clock(s.start)+'–'+clock(s.end),s.teacher,s.student,s.lessonId || s.taskId].join(' · '))
        },button);
        if (!verification) return;
      }
      if (!button.isConnected) return;
      button.disabled = true;
      try {
        await post('accounts/status', { accountId: id(row), status: disable ? 'disabled' : 'active',...verification });
        await load();
      } catch (error) { message.textContent = error.message; }
      finally { button.disabled = false; }
    };
    form.onsubmit = event => {
      event.preventDefault();
      try{sessionStorage.setItem(searchKey,JSON.stringify({query:form.elements.query.value.slice(0,120),role:form.elements.role.value}));}catch{}
      void load();
    };
    more.onclick = () => void load(true);
    bindPlacement(assignment,loadAssignments,placementTarget);
    audit.ontoggle = () => { if (audit.open) void loadAudit(); };
    void load();
  }

  window.MingshiV2Modules = window.MingshiV2Modules || {};
  window.MingshiV2Modules.ModuleAdminAccounts = {
    openPassword, render, renderMembership, renderStudentMembership, openStudentMembership, renderEnrollment, parentLinkMarkup, bindParentLink
  };
})();


;
/* frontend/modules/module-admin-review.js */
(() => {
  'use strict';
  const api = () => window.MingshiV2Api;
  const app = () => window.MingshiV2App;
  const esc = value => api().escapeHtml(value ?? '');
  const base = '/api/v1/combat/admin/';
  const names = { cn:'语文',math:'数学',en:'英语',phys:'物理',chem:'化学',bio:'生物',hist:'历史',geo:'地理',politics:'政治' };
  const maxima = { cn:120,math:120,en:120,phys:70,chem:50,politics:60,hist:60 };
  const abilityLabels = { fast:'接受较快', regular:'正常', intensive:'极度薄弱' };

  function label(plan) { return plan.label || plan.subjectPlan?.label || names[plan.subject] || '全科'; }
  function render(host, board, { onSaved, teacherName } = {}) {
    if (!host || !board?.student || app()?.getSession()?.role !== 'admin') return;
    const { plans: saved, lessons, student, parentReviews = [] } = board;
    const enrolled = student.enrolledSubjects || [];
    const stage = student.gradeBand === 'art' ? 'art_culture' : student.stage;
    const plans = enrolled.length ? enrolled.map(subject => saved.find(plan => plan.subject === subject) || {
      subject, stage, startScore: null, targetScore: null, maxScore: stage === 'junior' ? maxima[subject] :
        ['cn','math','en'].includes(subject) ? 150 : 100
    }) : saved;
    if (!plans.length) {
      host.innerHTML = '<p class="workbench-empty">该学员尚未保存分科目标，建档定级后可审核目标与排课。</p>';
      return;
    }
    const sum = field => plans.reduce((total,plan) => total + (Number(plan[field]) || 0),0);
    const total = plans.length > 1 && (enrolled.length || student.sceneMode !== 'weekend_burst') ? {
      subject:'total', label:enrolled.length ? '已报名科目组合' : '全科总目标', stage:plans[0].stage, startScore:sum('startScore'), targetScore:sum('targetScore'),
      maxScore:sum('maxScore'), examDate:plans.map(plan=>plan.examDate).sort().at(-1), learningAbility:plans[0].learningAbility
    } : null;
    const scopes = new Map([...(total ? [total] : []),...plans].map(plan=>[plan.subject,plan]));
    const flagged = saved.filter(plan => scopes.has(plan.subject) && (plan.lagStatus === 'warning' || plan.progress?.needsAttention));
    host.innerHTML = `<section class="v2-card role-admin-review">
      <h3 class="v2-card-title">目标计划审核</h3>
      <p>测算后确认才会更新该学员的计划。已归档成绩和已上课记录可继续查阅。</p>
      <form class="v2-filter-row" data-adm-target-form>
        <label>规划范围 <select name="scope" class="v2-select">${[...scopes].map(([key,plan])=>`<option value="${esc(key)}">${esc(label(plan))}</option>`).join('')}</select></label>
        <label data-adm-own-start>起步分 <input name="start" class="v2-input" type="number" min="0" step="1" required></label>
        <label>目标分 <input name="target" class="v2-input" type="number" min="1" step="1" required></label>
        <label>考试截止日 <input name="examDate" type="date" class="v2-input" required></label>
        <label>学员接受能力 <select name="ability" class="v2-select">${Object.entries(abilityLabels).map(([key, value]) =>
          `<option value="${key}">${value}</option>`).join('')}</select></label>
        <div data-adm-enrolled-scores></div>
        <button class="v2-btn v2-btn-primary" data-staff-icon="target">测算调整方案</button>
      </form><div data-adm-target-result></div>
      ${flagged.length ? `<h4>进度滞后与家长意见</h4><ul class="role-plan-reviews">${flagged.map(plan => {
        const recent = parentReviews.find(value=>value.planId === plan.planId && value.revision === plan.revision);
        const opinion = recent ? `${recent.displayName} · ${recent.decision === 'lower' ? '保稳妥降低目标' : '保目标补齐进度'} · ${recent.signedAt}` : '当前方案待家长确认';
        return `<li><strong>${esc(label(plan))} ${Math.round(plan.targetScore)} 分</strong><span>${esc(opinion)}</span>
          <div class="v2-filter-row"><button type="button" class="v2-btn v2-btn-sm" data-adm-plan-action="catchup" data-staff-icon="check" data-adm-plan-scope="${esc(plan.subject)}">应用补齐方案</button>
          <button type="button" class="v2-btn v2-btn-sm" data-adm-plan-action="lower" data-staff-icon="activity" data-adm-plan-scope="${esc(plan.subject)}">审核并应用降目标</button></div></li>`;
      }).join('')}</ul>` : ''}
      ${lessons.length ? `<details class="role-batch"><summary>批量导出两小时面授讲义</summary><p>可同时选择 1–8 节，合并下载含独立 Word 文件的 ZIP。</p>
        <form data-adm-batch-form><div class="role-lesson-checks">${lessons.map((lesson,index)=>`<label><input type="checkbox" name="lesson" value="${index}"> ${esc(lesson.date || '待安排')} · ${esc(names[lesson.subjectKey] || lesson.subjectLabel)}第 ${Number(lesson.lessonNumber)} 节</label>`).join('')}</div>
        <button class="v2-btn v2-btn-sm" data-staff-icon="file-down">批量导出 Word</button><p role="status" data-adm-batch-message></p></form></details>` : ''}
    </section>`;
    const form = host.querySelector('[data-adm-target-form]');
    const result = host.querySelector('[data-adm-target-result]');
    const enrolledScores = form.querySelector('[data-adm-enrolled-scores]');
    const submit = form.querySelector('button');
    let editRevision = 0;
    async function send(action, plan) {
      return api().requestJson(`${base}plan-manage`,{method:'POST',timeoutMs:65000,body:{studentId:student.studentId,action,plan}});
    }
    function confirmReplacement(plan) {
      const owner = (student.displayAlias || student.displayName || '学员') + '（' + student.studentId + '）· ' + label(plan);
      return window.MrxuDialogs.replaceSchedule(owner, lessons, plan.subject);
    }
    function setScope() {
      editRevision++;
      const plan = scopes.get(form.elements.scope.value);
      const grouped = enrolled.length > 1 && plan.subject === 'total';
      form.elements.start.closest('label').hidden = form.elements.start.disabled = grouped || plan.subject === 'total';
      form.elements.start.value = plan.startScore ?? '';
      form.elements.start.max = plan.maxScore;
      form.elements.target.closest('label').hidden = form.elements.target.disabled = grouped;
      form.elements.target.value = plan.targetScore ?? '';
      form.elements.target.max = plan.maxScore;
      form.elements.examDate.value = plan.examDate || '';
      form.elements.ability.value = plan.learningAbility || 'regular';
      enrolledScores.innerHTML = grouped ? `<p>报名学科满分 ${plan.maxScore} 分</p>` + plans.map(lane => `<div data-adm-score-lane="${esc(lane.subject)}" class="dyn-fields">
        <label>${esc(names[lane.subject])}起步分 <input data-lane-start type="number" class="v2-input" min="0" max="${lane.maxScore}" step="1" required value="${esc(lane.startScore ?? '')}"></label>
        <label>${esc(names[lane.subject])}目标分 <input data-lane-target type="number" class="v2-input" min="0" max="${lane.maxScore}" step="1" required value="${esc(lane.targetScore ?? '')}"></label></div>`).join('') : '';
      result.replaceChildren();
    }
    form.elements.scope.onchange = setScope;
    form.oninput = () => { editRevision++; result.replaceChildren(); };
    setScope();
    form.onsubmit = async event => {
      event.preventDefault();
      if (submit.disabled) return;
      const plan = scopes.get(form.elements.scope.value);
      const inputs = [...enrolledScores.querySelectorAll('[data-adm-score-lane]')].map(row => ({ subjectKey: row.dataset.admScoreLane,
        startScore: row.querySelector('[data-lane-start]').valueAsNumber, targetScore: row.querySelector('[data-lane-target]').valueAsNumber }));
      const startScore = inputs.length ? inputs.reduce((total,row)=>total+row.startScore,0)
        : plan.subject === 'total' ? Math.round(plan.startScore) : form.elements.start.valueAsNumber;
      const targetScore = inputs.length ? inputs.reduce((total,row)=>total+row.targetScore,0) : form.elements.target.valueAsNumber;
      const examDate = form.elements.examDate.value;
      const learningAbility = form.elements.ability.value;
      const requestedRevision = editRevision;
      if (!Number.isFinite(startScore) || !Number.isFinite(targetScore) || targetScore <= startScore) {
        result.textContent = '请填写起步分与更高的目标分。';
        return;
      }
      const input = plan.subject === 'total' ? {
        stage: plan.stage, subject: plan.subject, startScore, targetScore, examDate, learningAbility,
        ...(inputs.length ? { scope:'enrolled_subjects' } : {}),
        subjects: inputs.length ? inputs : plans.map(row => ({ subjectKey: row.subject, startScore: row.startScore }))
      } : {
        stage: plan.stage, scope: 'single_subject', target_subject: plan.subject, current_score: startScore,
        target_score: targetScore, exam_date: examDate, ability_level: learningAbility,
        ...(plan.stage === 'junior' && plan.subject === 'math' ? { juniorMathMax: plan.maxScore } : {})
      };
      submit.disabled = true;
      result.textContent = '正在测算…';
      try {
        const data = await send('preview',input);
        if (!host.isConnected) return;
        if (requestedRevision !== editRevision) return;
        const candidate = data.preview;
        const delivery = candidate.delivery;
        const effort = delivery ? ` · 总需 ${delivery.requiredMinutes} 分钟 · 每日净学习 ${delivery.requiredDailyMinutes ?? '—'} 分钟 · ${delivery.lessonCount} 节 × 2 小时面授` : '';
        result.innerHTML = `<p role="status">${Math.round(candidate.startScore)} → ${Math.round(candidate.targetScore)} 分${esc(effort)} · ${esc(candidate.feasibility?.message)}</p>
          ${candidate.feasible ? '<button type="button" class="v2-btn v2-btn-primary" data-adm-target-commit data-staff-icon="check">确认更新目标与排课</button>' : ''}`;
        result.querySelector('[data-adm-target-commit]')?.addEventListener('click', async event => {
          const commit = event.currentTarget;
          if (!await confirmReplacement(plan) || !commit.isConnected || requestedRevision !== editRevision) return;
          commit.disabled = true;
          try { await send('commit',{...input,previewToken:data.previewToken,expectedRevisions:data.currentRevisions});
            app().toast('已更新学员目标与排课。','success'); onSaved?.(); }
          catch (error) { result.textContent=error.message; }
        });
      } catch (error) { result.textContent=error.data?.message || error.message; }
      finally { submit.disabled=false; }
    };
    host.querySelectorAll('[data-adm-plan-action]').forEach(button=>button.onclick=async()=>{
      if (button.disabled) return;
      const plan = scopes.get(button.dataset.admPlanScope);
      if (!await confirmReplacement(plan) || !button.isConnected) return;
      button.disabled=true;
      try { await send(button.dataset.admPlanAction,{stage:plan.stage,subject:plan.subject,planId:plan.planId,expectedRevision:plan.revision});
        app().toast('已应用教务调整。','success');onSaved?.(); }
      catch (error) { result.textContent=error.message; }
      finally { button.disabled=false; }
    });
    const batch = host.querySelector('[data-adm-batch-form]');
    if (batch) batch.onsubmit=async event=>{
      event.preventDefault();
      const button=batch.querySelector('button');
      const status=batch.querySelector('[data-adm-batch-message]');
      const chosen=new FormData(batch).getAll('lesson').map(index=>lessons[Number(index)]).filter(Boolean);
      if (chosen.length<1 || chosen.length>8) {status.textContent='请选择 1–8 节课。';return;}
      button.disabled=true;
      try { await api().downloadBinaryDocx(`${base}lessons/docx-batch`,{method:'POST',fileName:'面授攻坚讲义批量导出.zip',body:{
        studentId:student.studentId,teacherName:teacherName?.() || '',lessons:chosen.map(row=>({stage:row.stage,subject:row.subjectKey,planId:row.planId,lessonId:row.lessonId})) }});
        status.textContent='已生成批量讲义。'; }
      catch (error) {status.textContent=error.message;}
      finally {button.disabled=false;}
    };
  }

  window.MingshiV2Modules = window.MingshiV2Modules || {};
  window.MingshiV2Modules.ModuleAdminReview = { render };
})();

;
/* frontend/modules/module-admin-direct-grant.js */
(() => {
  'use strict';

  const api = () => window.MingshiV2Api;
  const escape = value => api().escapeHtml(String(value ?? ''));
  const base = '/api/admin/students';
  const bands = { senior: '高中', art: '艺考文化课', junior: '初中' };
  const names = { cn: '语文', math: '数学', en: '英语', phys: '物理', chem: '化学', bio: '生物', hist: '历史', geo: '地理', politics: '政治' };
  const picker = () => window.MingshiEnrolledSubjects;
  const family = () => window.MingshiV2Components.FamilyBinding;
  const studentProfile = () => window.MingshiV2Components.AdminStudentProfile;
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
      page = await api().requestJson(`/api/admin/accounts?role=teacher&offset=${teachers.length}&schedule=1`);
      teachers.push(...page.accounts);
    } while (page.hasMore && page.accounts.length);
    return teachers;
  }

  function credential(host, student, password, planTitle, passwordReset = false) {
    const labels = (student.allowedSubjects || []).map(key => names[key] || key).join('、');
    const permissions = [planTitle || student.planCode, labels].filter(Boolean).join(' · ');
    family().renderReceipt(host, student, password, {
      permissions, expiry:student.expiresAt ? formatExpiry(student.expiresAt) : '', dismissible:true, passwordReset
    });
    host.scrollIntoView({ block: 'nearest' });
  }

  function showEditor(host, student, mode, plans, reload) {
    const dialog = host.querySelector('[data-direct-editor]');
    if (mode === 'password') return window.MingshiV2Modules.ModuleAdminAccounts.openPassword(student);
    const selected = plans.find(plan => plan.planCode === student.planCode);
    dialog.innerHTML = `<form>
      <h3 id="directEditorTitle">追加单科或续期</h3>
      <p>${escape(student.displayName)} · ${escape(student.username)}</p>
        ${picker().markup(student.band)}
        <p class="direct-grant-note">留空延长当前授权，选择学科可追加开通或续期该科。</p>
        <label>有效天数<input class="v2-input" name="valid_days" type="number" min="1" max="1095" required value="${selected?.defaultDays || 90}"></label>
      <p class="direct-grant-status" role="status"></p>
      <div class="scene-actions"><button type="button" class="v2-btn" data-direct-cancel data-staff-icon="x">取消</button>
      <button type="submit" class="v2-btn v2-btn-primary">保存授权</button></div>
    </form>`;
    const form = dialog.querySelector('form');
    picker().bind(form);
    dialog.querySelector('[data-direct-cancel]').addEventListener('click', () => dialog.close());
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const data = new FormData(form);
      const button = form.querySelector('[type=submit]');
      if (button.disabled) return;
      button.disabled = true;
      try {
        const subjects = data.getAll('allowed_subjects');
        const singlePlan = plans.find(plan => plan.trackBand === student.band && plan.scopeType === 'single_subject');
        await post(`${base}/${encodeURIComponent(student.accountId)}/append-grant`, {
          ...(subjects.length && singlePlan ? { plan_code: singlePlan.planCode } : {}),
          allowed_subjects: subjects, valid_days: Number(data.get('valid_days'))
        });
        dialog.close();
        reload();
      } catch (error) {
        message(form.querySelector('[role=status]'), error.message || '操作暂未完成，请重试。', true);
      } finally { button.disabled = false; }
    });
    dialog.addEventListener('close', () => dialog.replaceChildren(), { once: true });
    dialog.showModal();
  }

  function render(host, onProfileSaved, sourceKey='') {
    host.innerHTML = `<section class="workbench-card direct-grant" aria-labelledby="directGrantTitle">
      <h2 id="directGrantTitle">极速建档授权</h2>
      <form data-direct-create>
        <fieldset><legend>学员基础信息</legend><div class="direct-grant-grid">
          <label>学员姓名<input class="v2-input" name="student_name" required maxlength="50" autocomplete="off"></label>
          <label>登录账号或手机号<input class="v2-input" name="username" required minlength="3" maxlength="48" autocomplete="off"></label>
          <label>初始密码<input class="v2-input" name="password" type="password" required minlength="8" maxlength="128" autocomplete="new-password" placeholder="至少 8 位，含英文字母和数字"></label>
          <label>学段<select class="v2-select" name="band">${Object.entries(bands).map(([key, label]) => option(key, label)).join('')}</select></label>
          <label>学习模式<select class="v2-select" name="study_mode"></select></label>
          <label>备注<input class="v2-input" name="remark" maxlength="300"></label>
        </div></fieldset>
        <fieldset><legend>套餐和学科</legend><div class="direct-grant-grid">
          <label>会员等级<select class="v2-select" name="plan_code" required><option value="">正在读取会员等级…</option></select></label>
          <label>有效天数<input class="v2-input" name="valid_days" type="number" min="0" max="1095" required></label>
          <label>当前分数<input class="v2-input" name="current_score" type="number" min="0" step="0.5" required></label>
          <label>目标分数<input class="v2-input" name="target_score" type="number" min="0.5" step="0.5" required></label>
        </div>${picker().markup('senior', ['math'], 'data-direct-subjects')}</fieldset>
        <fieldset><legend>按科派师</legend>
          <label>筛选在岗老师<input type="search" class="v2-input" data-teacher-search placeholder="姓名、学科或编号尾号" autocomplete="off"></label>
          <div class="direct-grant-grid" data-direct-staff></div>
          <small>可单独为每科选老师。显示未来 7 天已约课次，上课前仍须核对师生时间。</small>
        </fieldset>
        <p data-safe-draft>切换页面会保留学段、模式、套餐、学科和派师。姓名、账号、分数、密码、备注不会进入草稿。</p>
        <section data-intake-check aria-live="polite"></section>
        <p class="direct-grant-status" role="status" data-direct-status></p>
        <button type="submit" class="v2-btn v2-btn-primary direct-grant-submit" data-staff-icon="shield-check" disabled>确认建档并立即生效授权</button>
      </form>
      <div data-direct-credential></div>
    </section>
    <section class="workbench-card direct-grant" aria-labelledby="directGrantListTitle">
      <h2 id="directGrantListTitle">已建档直通授权学员</h2>
      <form class="direct-grant-search" data-direct-search><label>搜索学员<input class="v2-input" name="q" type="search" maxlength="80" placeholder="姓名、账号或手机号"></label>
        <button class="v2-btn" type="submit" data-staff-icon="search" data-staff-tool>搜索</button></form>
      <p class="direct-grant-status" role="status" data-direct-list-status></p><div data-direct-rows></div>
      <button type="button" class="v2-btn" data-direct-more hidden>加载更多</button>
    </section><dialog class="account-dialog direct-grant-dialog" aria-labelledby="directEditorTitle" data-direct-editor></dialog>`;
    const form = host.querySelector('[data-direct-create]');
    picker().bind(form);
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

    const actor=api().getSessionAuth()?.accountId;
    const draftKey='mrxu.intake.'+actor;
    let restored=null,assigned={},ready=false,checking=0,matches=[],source=null;
    const checkBox=form.querySelector('[data-intake-check]');
    const choices=form.querySelector('[data-direct-staff]');
    const searchStaff=form.querySelector('[data-teacher-search]');
    const selected=()=>new FormData(form).getAll('allowed_subjects');
    try{if(!sourceKey&&actor)restored=JSON.parse(sessionStorage.getItem(draftKey));}catch{}
    const writeDraft=()=>{
      if(!ready||!actor||api().getSessionAuth()?.accountId!==actor)return;
      const draft={band:fields.band.value,mode:fields.study_mode.value,plan:fields.plan_code.value,
        subjects:selected(),teachers:Object.fromEntries(Object.entries(assigned).filter(([,id])=>typeof id==='string'&&id))};
      try{sessionStorage.setItem(draftKey,JSON.stringify(draft));}catch{}
    };
    function refreshTeachers() {
      const keys=selected(),term=searchStaff.value.trim().toLowerCase();
      choices.innerHTML=keys.map((subject,index)=>{
        const name=names[subject]||subject;
        const key=fields.band.value+':'+subject;
        const keep=assigned[key];
        const eligible=teachers.filter(p=>p.active&&(!p.subjectKeys?.length||p.subjectKeys.includes(subject)));
        const label=p=>`${p.displayName} · ${name} · 尾号 ${p.accountId.slice(-5)} · 已约 ${p.weekLoad??'—'} 节 · ${p.availability||'时段待核对'}`;
        const options=eligible.filter(p=>p.accountId===keep||!term||label(p).toLowerCase().includes(term));
        return `<label>${escape(name)}老师<select class="v2-select" data-teacher-subject="${escape(subject)}" name="${index?'teacher_'+subject:'teacher_id'}">
          ${option('',eligible.length?'暂不指派':'暂无可选老师')}${options.map(p=>option(p.accountId,label(p))).join('')}</select>
          <small data-staff-brief></small></label>`;
      }).join('')||'<p>请先选择学科。</p>';
      for(const select of choices.querySelectorAll('select')){
        const key=fields.band.value+':'+select.dataset.teacherSubject;
        const keep=assigned[key];
        if(keep&&[...select.options].some(o=>o.value===keep))select.value=keep;
        const summary=select.nextElementSibling;
        const reflect=()=>{summary.textContent=select.value?select.selectedOptions[0].textContent:keep&&teachers.length?'原老师已不可选，请重新确认。':'';};
        select.onchange=()=>{assigned[key]=select.value;reflect();writeDraft();};
        reflect();
      }
    }
    searchStaff.oninput=refreshTeachers;
    form.addEventListener('change',writeDraft);
    function currentPicks(){
      return Object.fromEntries([...choices.querySelectorAll('select')].filter(s=>s.value).map(s=>[s.dataset.teacherSubject,s.value]));
    }
    function renderMatches() {
      const clash=matches.some(m=>['login','linked'].includes(m.reason));
      checkBox.innerHTML=`${source?`<p>带入来源　${escape(source.channel||'艺考报名')} · 联系方式尾号 ${escape(source.contactSuffix)}。请核对孩子姓名，另设学员账号。</p>`:''}
        ${matches.length?`<h3>已有相似档案 · ${matches.length}</h3><ul>${matches.map((m,i)=>`<li>
          <strong>${escape(m.displayName)}</strong>　${escape(bands[m.band]||'')} · ${escape(m.username)} · 学号尾号 ${escape(m.studentId.slice(-6))}
          ${m.status==='active'?`<button type="button" class="v2-btn v2-btn-sm" data-same-person="${i}">使用此档案</button>`:'已停用'}</li>`).join('')}</ul>
          ${clash?'<p>账号或线索已存在，请使用原档案。</p>':'<label><input type="checkbox" data-distinct> 已核对，确为不同学员</label>'}`:source?'<p>未发现同名或同联系方式的学员。</p>':''}`;
      for(const btn of checkBox.querySelectorAll('[data-same-person]'))btn.onclick=async()=>{
        const person=matches[btn.dataset.samePerson];
        if(!person)return;
        try{
          if(source&&person.reason!=='linked'){
            if(!await window.MrxuDialogs.ask({title:'关联已有档案？',detail:person.displayName+' · '+person.username+' · '+person.studentId+'。保留原权益与课表。',accept:'确认关联'}))return;
            await post('/api/admin/intake',{sourceKey,studentId:person.studentId,confirmed:true});
          }
          host.dispatchEvent(new CustomEvent('admin:existing',{bubbles:true,detail:{studentId:person.studentId}}));
        }catch(error){message(status,error.message||'关联未完成，请核对学员。',true);}
      };
    }
    let checkedKey='';
    async function match(initial=false) {
      const version=++checking;
      const params=new URLSearchParams({name:fields.student_name.value.trim(),username:fields.username.value.trim()});
      if(sourceKey)params.set('sourceKey',sourceKey);
      if(!initial&&checkedKey===params.toString())return;
      const res=await api().requestJson('/api/admin/intake?'+params,{upgradeOnLocked:false});
      if(!host.isConnected||version!==checking||actor!==api().getSessionAuth()?.accountId)return;
      checkedKey=params.toString();
      matches=res.matches||[];
      if(initial&&res.source) {
        source=res.source;
        fields.student_name.value=source.name||'';
        fields.band.value=source.band;
        updateBand();
        fields.current_score.value=source.currentScore??'';
        fields.target_score.value=source.targetScore??'';
        form.querySelector('[data-enrolled-options]').innerHTML=picker().choices(source.band,source.subjects);
        refreshTeachers();
      }
      renderMatches();
    }
    for(const field of [fields.student_name,fields.username]){
      field.oninput=()=>{checkedKey='';++checking;};
      field.onblur=()=>match().catch(()=>message(status,'同人查重暂未完成，提交时将再次核对。',true));
    }
    function updatePlan() {
      const plan = plans.find(item => item.planCode === fields.plan_code.value);
      submit.disabled = !plan;
      if (!plan) return;
      fields.valid_days.value = plan.defaultDays ?? plan.durationDays ?? 0;
      fields.valid_days.readOnly = plan.scopeType === 'free';
      refreshTeachers();
    }
    function updateBand() {
      const band = fields.band.value;
      form.querySelector('[data-enrolled-options]').innerHTML = picker().choices(band, ['math']);
      fields.study_mode.innerHTML = [...modes[band], ['online_member', '自主提分检测'], ['qbank_practice', '九维题库自主刷题']]
        .map(([value, label]) => option(value, label)).join('');
      const options = plans.filter(plan => plan.active && (plan.trackBand === 'all' || plan.trackBand === band));
      fields.plan_code.innerHTML = options.map(plan => option(plan.planCode, plan.title)).join('');
      const single = options.find(plan => plan.scopeType === 'single_subject');
      if (single) fields.plan_code.value = single.planCode;
      updatePlan();writeDraft();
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
          <thead><tr><th>学员</th><th>学段</th><th>已开通权益</th><th>有效期至</th><th>家庭绑定码</th><th>操作</th></tr></thead>
          <tbody>${students.map(student => `<tr><td><strong>${escape(student.displayName)}</strong><br>${escape(student.username)}</td>
            <td>${escape(bands[student.band] || student.band)}</td><td>${escape((student.subscriptions?.length ? student.subscriptions.map(grant =>
            [grant.title || grant.planCode, names[grant.allowedSubject]].filter(Boolean).join(' · ')) : [(student.allowedSubjects || [])
            .map(key => names[key] || key).join('、')]).join('、') || '免费体验')}</td>
            <td>${escape(formatExpiry(student.expiresAt))}</td><td data-direct-bind-code></td><td><button type="button" class="v2-btn v2-btn-sm" data-direct-extend="${escape(student.accountId)}" data-staff-icon="plus" data-staff-tool>追加单科/续期</button>
              <button type="button" class="v2-btn v2-btn-sm" data-direct-password="${escape(student.accountId)}" data-staff-icon="key-round" data-staff-tool>重置密码</button>
              ${studentProfile()?.actions(student.accountId) || ''}</td></tr>`).join('')}</tbody></table></div>` : '';
        rows.querySelectorAll('[data-direct-bind-code]').forEach((cell, index) => family().renderRow(cell, students[index], student =>
          family().refreshReceipt(host.querySelector('[data-direct-credential]'), student)));
        studentProfile()?.bind(rows, change => {
          const receipt = host.querySelector('[data-direct-credential]');
          if (receipt.querySelector('[data-family-receipt-parent]')?.dataset.accountId === change.requestedId) receipt.replaceChildren();
          onProfileSaved?.(change);
          void list();
        });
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
      input.teachersBySubject=currentPicks();
      if(input.allowed_subjects.length)input.teacher_id=input.teachersBySubject[input.allowed_subjects[0]]||'';
      if(sourceKey)input.sourceKey=sourceKey;
      for (const key of ['valid_days', 'current_score', 'target_score']) input[key] = Number(input[key]);
      if (!input.allowed_subjects.length || input.current_score >= input.target_score) {
        message(status, '请选择授权学科，并填写高于当前分数的目标分数。', true);
        return;
      }
      submit.disabled = true;
      message(status, '正在建档并开通授权…');
      try {
        await match();
        if(!host.isConnected||actor!==api().getSessionAuth()?.accountId)return;
        if(matches.length&&!checkBox.querySelector('[data-distinct]')?.checked){
          message(status,'请先核对已有档案。',true);checkBox.scrollIntoView({block:'center'});return;
        }
        input.distinctPerson=!!matches.length;
        const { student,teacherAssignments=[] } = await post(`${base}/direct-grant`, input);
        if (!host.isConnected) return;
        credential(host.querySelector('[data-direct-credential]'), student, input.password,
          plans.find(plan => plan.planCode === input.plan_code)?.title);
        ready=false;assigned={};source=null;sourceKey='';matches=[];checkedKey='';checking++;
        try{sessionStorage.removeItem(draftKey);}catch{}
        form.reset();renderMatches();
        updateBand();ready=true;
        message(status, '建档成功，学员可以立即登录。已派师 '+teacherAssignments.length+' 科。');
        void list();
      } catch (error) { message(status, error.message || '建档暂未完成，请重试。', true); }
      finally { submit.disabled = false; }
    });
    void api().requestJson('/api/v1/membership/admin').then(async data => {
      plans=data.plans||[];
      if(restored&&Object.hasOwn(bands,restored.band))fields.band.value=restored.band;
      updateBand();
      if(restored){
        if([...fields.study_mode.options].some(o=>o.value===restored.mode))fields.study_mode.value=restored.mode;
        if([...fields.plan_code.options].some(o=>o.value===restored.plan))fields.plan_code.value=restored.plan;
        if(Array.isArray(restored.subjects))form.querySelector('[data-enrolled-options]').innerHTML=picker().choices(fields.band.value,restored.subjects);
        assigned=restored.teachers||{};
        updatePlan();
        form.querySelector('[data-safe-draft]').textContent='学段、方案、学科和老师草稿已恢复。请核对后重新填写个人信息。';
      }
      if(sourceKey)await match(true);
      ready=true;
    })
      .catch(error => message(status, error.message || '会员等级暂时无法读取。', true));
    void loadTeachers().then(data => { teachers = data; refreshTeachers(); })
      .catch(() => { message(status,'授课老师名单暂不可用，请稍后再选。',true); });
    void list();
  }

  window.MingshiV2Modules = window.MingshiV2Modules || {};
  window.MingshiV2Modules.ModuleAdminDirectGrant = { render };
})();

;
/* frontend/modules/module-admin-referrals.js */
(() => {
  'use strict';

  const endpoint = '/api/admin/referrals';
  const statuses = { pending: '待跟进', visited: '已到访', enrolled: '已报名' };
  const tones = { pending: 'gray', visited: 'yellow', enrolled: 'green' };
  const subjectLabels = { hist: '历史', phys: '物理', geo: '地理', politics: '政治', chem: '化学', bio: '生物' };
  const metrics = [
    ['visit', '访问'], ['diagnose', '完成测算'], ['trial_card', '试背卡片'], ['trial_question', '试做题目'],
    ['share_click', '点击分享'], ['secondary', '二次传播'], ['lead_submit', '提交线索'], ['enrolled', '已报名'],
    ['trial_3d_visit', '三天体验访问'], ['trial_3d_secondary', '体验二次转发'], ['trial_3d_register', '体验注册']
  ];
  const api = () => window.MingshiV2Api;
  const esc = value => api().escapeHtml(value ?? '');
  const date = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai', dateStyle: 'short', timeStyle: 'short', hourCycle: 'h23'
  });

  function formattedDate(value) {
    const input = String(value ?? '').replace(/^(\d{4}-\d\d-\d\d) (\d\d:\d\d:\d\d)$/, '$1T$2Z');
    const time = Date.parse(input);
    return Number.isFinite(time) ? date.format(time) : '—';
  }

  function sessionOwner() {
    const session = api().getSessionAuth();
    return session?.role === 'admin' ? session.accountId || session.studentId : '';
  }

  const current = view => view.host.isConnected && view.owner === sessionOwner();
  const value = (stats, key) => Number(stats?.[key]) || 0;
  const channelName = channel => channel.teacherName || channel.orgName || channel.code;
  const direct = channel => channel.isDirect || channel.code === 'DIRECT';
  const publicUrl = code => new URL('/?ref=' + encodeURIComponent(code), 'https://art.mrxu.uk').href;
  const request = (path = endpoint, options) => api().requestJson(path, { ...options, upgradeOnLocked: false });

  function skeleton(label) {
    return window.MrxuStaffConsole?.skeleton(label) || `<p role="status">${label}</p>`;
  }

  function action(label, icon, attributes, compact = false) {
    return `<button type="button" class="v2-btn v2-btn-sm" data-staff-icon="${icon}"
      ${compact ? 'data-staff-tool' : ''} ${attributes}>${label}</button>`;
  }

  const channelActions = (channel, { details = true } = {}) => !details && direct(channel) ? '' : `<div class="staff-tools referral-actions"
      role="group" aria-label="${esc(channelName(channel))}渠道操作">
    ${details ? action('查看渠道详情', 'folder-open', `data-referral-open="${esc(channel.code)}"`, true) : ''}
    ${direct(channel) ? '' : action('复制专属链接', 'copy', `data-referral-copy="${esc(channel.code)}"`, details) +
      action('生成二维码海报', 'file-down', `data-referral-poster="${esc(channel.code)}"`, details)}</div>`;

  function channelTable(view) {
    return `<div class="workbench-table-wrap referral-table-wrap" role="region" tabindex="0" aria-label="渠道漏斗表" data-referral-focus>
      <table class="workbench-table referral-table"><caption class="referral-sr-only">渠道转化与二次传播</caption>
      <thead><tr><th scope="col">渠道</th>${metrics.map(([, label]) => `<th scope="col">${label}</th>`).join('')}
        <th scope="col">操作</th></tr></thead><tbody>
      ${view.channels.map(channel => `<tr>
        <th scope="row"><strong>${esc(channelName(channel))}</strong>
          ${channel.teacherName && channel.orgName ? `<span class="referral-secondary">${esc(channel.orgName)}</span>` : ''}
          ${direct(channel) ? '' : `<code>${esc(channel.code)}</code>`}
          ${channel.remark ? `<span class="referral-secondary">${esc(channel.remark)}</span>` : ''}</th>
        ${metrics.map(([key]) => `<td class="referral-count">${value(channel.stats, key)}</td>`).join('')}
        <td>${channelActions(channel)}</td>
      </tr>`).join('') || `<tr><td colspan="${metrics.length + 2}">暂无招生渠道。</td></tr>`}</tbody></table></div>`;
  }

  function referralChain(channel, lead) {
    const via = lead.chain?.length ? lead.chain : lead.viaVisitorId ? [{ name: lead.viaName }] : [];
    const chain = [direct(channel) ? '自然到访' : channelName(channel), ...via.map(hop => hop.name || '访客'),
      lead.studentName || '学员'];
    return `<ol class="referral-chain" aria-label="转介绍路径">${chain.map(name => `<li>${esc(name)}</li>`).join('')}</ol>
      ${lead.viaSequence ? `<span class="referral-secondary">第 ${Number(lead.viaSequence)} 层传播</span>` : ''}`;
  }

  function leadRow(channel, lead) {
    const selected = Object.hasOwn(statuses, lead.status) ? lead.status : 'pending';
    const phone = String(lead.parentPhone || '').trim();
    const call = /^(\+)?[0-9() -]{5,25}$/.test(phone) ? `<a href="tel:${esc(phone.replace(/[() -]/g, ''))}">${esc(phone)}</a>` : esc(phone);
    const subjects = Array.isArray(lead.subjects) ? lead.subjects.map(key => subjectLabels[key] || key).join('、') : '';
    return `<tr data-referral-lead="${esc(lead.id)}">
      <th scope="row"><strong>${esc(lead.studentName || '学员')}</strong><time class="referral-secondary">${formattedDate(lead.createdAt)}</time></th>
      <td>${esc(subjects || '—')}<span class="referral-secondary">${esc(lead.currentScore ?? '—')} → ${esc(lead.targetScore ?? '—')}</span></td>
      <td>${call || '—'}</td>
      <td>${referralChain(channel, lead)}</td>
      <td><div class="staff-tools referral-actions">
        <select class="v2-select" data-referral-status aria-label="${esc(lead.studentName || '学员')}的线索状态">
          ${Object.entries(statuses).map(([key, label]) => `<option value="${key}" ${key === selected ? 'selected' : ''}>${label}</option>`).join('')}
        </select>
        ${action('带入建档','user-round','data-intake-source="art:'+esc(lead.id)+'"',true)}
        ${action('保存线索状态', 'check', 'data-referral-save data-staff-tone="success"', true)}
        <span class="v2-badge ${tones[selected]}" data-referral-status-badge>${statuses[selected]}</span>
      </div></td>
    </tr>`;
  }

  function metricMarkup(channel) {
    return metrics.map(([key, label]) => `<div><dt>${label}</dt><dd>${value(channel.stats, key)}</dd></div>`).join('');
  }

  function channelDetail(view) {
    const channel = view.channel;
    return `<div class="staff-section-head referral-detail-head">
      <div><h3 data-referral-focus tabindex="-1">${esc(channelName(channel))}</h3>
        ${direct(channel) ? '' : `<code>${esc(channel.code)}</code>`}
        ${channel.teacherName && channel.orgName ? `<span>${esc(channel.orgName)}</span>` : ''}</div>
      <div class="staff-tools">${channelActions(channel, { details: false })}
        ${action('返回全部渠道', 'layout-dashboard', 'data-referral-back')}</div>
    </div>
    <dl class="referral-metrics" aria-label="渠道转化" data-referral-metrics>${metricMarkup(channel)}</dl>
    <h3>转介绍线索</h3>
    <div class="workbench-table-wrap referral-table-wrap" role="region" tabindex="0" aria-label="线索列表">
      <table class="workbench-table referral-table" data-referral-leads>
        <thead><tr><th scope="col">学员</th><th scope="col">选科与分数</th><th scope="col">家长电话</th>
          <th scope="col">转介绍路径</th><th scope="col">跟进状态</th></tr></thead>
        <tbody>${view.leads.map(lead => leadRow(channel, lead)).join('') || '<tr><td colspan="5">该渠道暂无线索。</td></tr>'}</tbody>
      </table>
    </div>
    ${view.hasMore ? action('加载更多线索', 'plus', 'data-referral-more') : ''}`;
  }

  async function load(view, code, { append = false, focus = false } = {}) {
    if (append && (!view.hasMore || view.loading)) return;
    const sequence = ++view.sequence;
    view.loading = true;
    view.status.textContent = '';
    const area = view.content;
    const opening = !view.loaded || (code || '') !== (view.channel?.code || '');
    if (opening) area.innerHTML = skeleton('正在读取招生渠道');
    area.setAttribute('aria-busy', 'true');
    const more = area.querySelector('[data-referral-more]');
    if (more) more.disabled = true;
    try {
      const query = code ? '?' + new URLSearchParams({ channel: code, offset: append ? view.leads.length : 0 }) : '';
      const data = await request(endpoint + query);
      if (!current(view) || sequence !== view.sequence) return;
      if (code && !data.channel) throw new Error('没有找到此渠道。');
      view.channels = data.channels || [];
      view.channel = data.channel || null;
      const firstNewRow = view.leads.length + 1;
      const newLeads = data.leads || [];
      view.leads = append ? view.leads.concat(newLeads) : newLeads;
      view.hasMore = Boolean(data.hasMore);
      view.loaded = true;
      area.innerHTML = view.channel ? channelDetail(view) : channelTable(view);
      if (append) view.status.textContent = `当前显示 ${view.leads.length} 条线索。`;
      if (focus) area.querySelector('[data-referral-focus]')?.focus();
      else if (append) area.querySelector(`[data-referral-leads] tbody tr:nth-child(${firstNewRow}) select`)?.focus();
    } catch (error) {
      if (current(view) && sequence === view.sequence) {
        if (opening) {
          area.replaceChildren();
          if (code) area.innerHTML = action('返回全部渠道', 'layout-dashboard', 'data-referral-back');
        }
        view.status.textContent = error.message || '暂时无法读取招生渠道。';
      }
    } finally {
      if (current(view) && sequence === view.sequence) {
        view.loading = false;
        area.removeAttribute('aria-busy');
        if (more?.isConnected) more.disabled = false;
      }
    }
  }

  function drawPoster(canvas, channel, qr) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('二维码海报暂时无法生成。');
    const family = '"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
    ctx.fillStyle = '#FAF9F6';
    ctx.fillRect(0, 0, 900, 1200);
    ctx.strokeStyle = '#DFDBD2';
    ctx.lineWidth = 2;
    ctx.strokeRect(34, 34, 832, 1132);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#1D1D1F';
    ctx.font = '700 62px ' + family;
    ctx.fillText('艺考 180 天消灯体验', 450, 222, 765);
    ctx.fillStyle = '#575650';
    ctx.font = '500 36px ' + family;
    ctx.fillText('扫码测算 · 试做 3 道题', 450, 299, 755);

    const modules = qr.getModuleCount();
    const unit = Math.floor(474 / (modules + 8));
    const span = unit * (modules + 8);
    const x = Math.floor((900 - span) / 2);
    const y = 410;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x, y, span, span);
    ctx.strokeStyle = '#DFDBD2';
    ctx.strokeRect(x - 1, y - 1, span + 2, span + 2);
    ctx.fillStyle = '#1D1D1F';
    for (let row = 0; row < modules; row += 1) {
      for (let column = 0; column < modules; column += 1) {
        if (qr.isDark(row, column)) ctx.fillRect(x + (column + 4) * unit, y + (row + 4) * unit, unit, unit);
      }
    }

    ctx.fillStyle = '#575650';
    ctx.font = '500 34px ' + family;
    ctx.fillText('渠道码 ' + channel.code, 450, 989, 710);
    ctx.font = '500 28px ' + family;
    ctx.fillText('art.mrxu.uk', 450, 1064);
  }

  async function poster(view, channel, opener) {
    const dialog = document.createElement('dialog');
    dialog.className = 'account-dialog referral-poster';
    dialog.setAttribute('aria-label', '渠道二维码海报');
    dialog.innerHTML = `<header class="staff-section-head"><h3>渠道二维码海报</h3>
        ${action('关闭', 'x', 'data-referral-close autofocus', true)}</header>
      <canvas width="900" height="1200" hidden role="img" aria-label="艺考 180 天消灯体验，渠道码 ${esc(channel.code)}"></canvas>
      <p role="status" data-poster-status>正在生成海报…</p>
      <div class="staff-tools">${action('下载 PNG 海报', 'download', 'data-referral-download disabled')}
        ${action('复制专属链接', 'copy', 'data-poster-copy')}</div>`;
    view.host.append(dialog);
    const close = dialog.querySelector('[data-referral-close]');
    const download = dialog.querySelector('[data-referral-download]');
    const posterStatus = dialog.querySelector('[data-poster-status]');
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => {
      dialog.remove();
      if (opener.isConnected) opener.focus();
    }, { once: true });
    dialog.querySelector('[data-poster-copy]').addEventListener('click', () => void copy(channel.code, posterStatus));
    dialog.showModal();

    try {
      const { qrcode } = await import('/public/membership/qrcode.js');
      if (!current(view) || !dialog.open) return;
      const qr = qrcode(0, 'M');
      qr.addData(publicUrl(channel.code), 'Byte');
      qr.make();
      const canvas = dialog.querySelector('canvas');
      drawPoster(canvas, channel, qr);
      canvas.hidden = false;
      posterStatus.textContent = '';
      download.disabled = false;
      download.addEventListener('click', () => canvas.toBlob(blob => {
        if (!blob) {
          posterStatus.textContent = '海报文件未能生成，请重试。';
          return;
        }
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = '艺考消灯体验-' + channel.code + '.png';
        view.host.append(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 3000);
      }, 'image/png'));
    } catch {
      if (dialog.open) posterStatus.textContent = '暂时无法生成二维码，可复制专属链接。';
    }
  }

  async function copy(code, status) {
    try {
      await navigator.clipboard.writeText(publicUrl(code));
      status.textContent = '专属链接已复制。';
    } catch {
      status.textContent = '请复制链接：' + publicUrl(code);
    }
  }

  async function refreshMetrics(view, code) {
    const requestNumber = ++view.metricSequence;
    const sequence = view.sequence;
    try {
      const data = await request(endpoint + '?' + new URLSearchParams({ channel: code, offset: 0 }));
      if (!current(view) || sequence !== view.sequence || requestNumber !== view.metricSequence || view.channel?.code !== code || !data.channel) return;
      view.channel = data.channel;
      const target = view.content.querySelector('[data-referral-metrics]');
      if (target) target.innerHTML = metricMarkup(view.channel);
    } catch {
      // The saved lead status remains visible if refreshed totals are temporarily unavailable.
    }
  }

  async function saveStatus(view, button) {
    const row = button.closest('[data-referral-lead]');
    const select = row.querySelector('[data-referral-status]');
    const lead = view.leads.find(item => String(item.id) === row.dataset.referralLead);
    const code = view.channel?.code;
    const status = select.value;
    if (!lead || status === lead.status || !Object.hasOwn(statuses, status) || button.disabled) return;
    select.disabled = button.disabled = true;
    view.status.textContent = '';
    try {
      const saved = await request(endpoint + '/leads/' + encodeURIComponent(lead.id), { method: 'PATCH', body: { status } });
      if (!current(view) || view.channel?.code !== code) return;
      const next = Object.hasOwn(statuses, saved.status) ? saved.status : status;
      lead.status = next;
      const record = [...view.content.querySelectorAll('[data-referral-lead]')].find(item => item.dataset.referralLead === row.dataset.referralLead);
      const badge = record?.querySelector('[data-referral-status-badge]');
      if (badge) {
        record.querySelector('[data-referral-status]').value = next;
        badge.className = 'v2-badge ' + tones[next];
        badge.textContent = statuses[next];
      }
      view.status.textContent = '线索状态已保存。';
      void refreshMetrics(view, code);
    } catch (error) {
      if (current(view)) view.status.textContent = error.message || '状态保存失败，请重试。';
    } finally {
      select.disabled = button.disabled = false;
    }
  }

  function render(host) {
    const owner = sessionOwner();
    if (!host || !owner) return;
    host.innerHTML = `<section class="workbench-card staff-referrals" aria-labelledby="adminReferralsTitle">
      <div class="staff-section-head"><h2 id="adminReferralsTitle">招生渠道与裂变追踪</h2>
        ${action('刷新渠道', 'refresh-cw', 'data-referral-refresh', true)}</div>
      <form class="referral-create" aria-label="新建招生渠道">
        <label>老师姓名<input class="v2-input" name="teacherName" maxlength="32" autocomplete="off" required></label>
        <label>学校或画室名<input class="v2-input" name="orgName" maxlength="64" autocomplete="off" required></label>
        <label>备注<input class="v2-input" name="remark" maxlength="180" autocomplete="off"></label>
        <button class="v2-btn v2-btn-primary" type="submit" data-staff-icon="plus">生成渠道码</button>
      </form>
      <p class="referral-status" role="status" aria-live="polite" data-referral-message></p>
      <div data-referral-content></div>
    </section>`;
    const view = { host, owner, sequence: 0, metricSequence: 0, channels: [], leads: [],
      content: host.querySelector('[data-referral-content]'), status: host.querySelector('[data-referral-message]') };
    const form = host.querySelector('form');
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const submit = form.querySelector('[type=submit]');
      if (submit.disabled) return;
      const payload = Object.fromEntries(Array.from(new FormData(form), ([key, text]) => [key, text.trim()]));
      if (!payload.teacherName || !payload.orgName) {
        view.status.textContent = '请填写老师姓名和学校或画室名。';
        form.elements[payload.teacherName ? 'orgName' : 'teacherName'].focus();
        return;
      }
      submit.disabled = true;
      view.status.textContent = '';
      try {
        const result = await request(endpoint, { method: 'POST', body: payload });
        if (!current(view)) return;
        if (!result.channel?.code) throw new Error('没有取得渠道码，请刷新渠道列表。');
        form.reset();
        await load(view, result.channel.code, { focus: true });
      } catch (error) {
        if (current(view)) view.status.textContent = error.message || '渠道生成失败，请重试。';
      } finally {
        submit.disabled = false;
      }
    });
    host.onclick = event => {
      const button = event.target.closest('button');
      if (!button || !current(view)) return;
      const { referralOpen, referralCopy, referralPoster } = button.dataset;
      const channel = view.channels.find(item => item.code === referralPoster) || view.channel;
      if (referralOpen) void load(view, referralOpen, { focus: true });
      else if (referralCopy) void copy(referralCopy, view.status);
      else if (referralPoster && channel && !direct(channel)) void poster(view, channel, button);
      else if (button.hasAttribute('data-referral-back')) void load(view, '', { focus: true });
      else if (button.hasAttribute('data-referral-refresh')) void load(view, view.channel?.code);
      else if (button.hasAttribute('data-referral-more')) void load(view, view.channel?.code, { append: true });
      else if (button.hasAttribute('data-referral-save')) void saveStatus(view, button);
    };
    void load(view);
  }

  window.MingshiV2Modules ||= {};
  window.MingshiV2Modules.ModuleAdminReferrals = { render };
})();

;
/* frontend/components/lesson-reservations.js */
// Schedule a dated study-plan lesson with one of the student's assigned teachers.
(() => {
  'use strict';

  function assignmentGuide() {
    return '<div class="workbench-actions"><p role="status">当前暂无有效师生科目分配，请先前往「学员与账号管理」完成分配</p>' +
      '<button type="button" class="v2-btn v2-btn-primary" data-lesson-assign>前往学员与账号管理</button></div>';
  }

  function mount(host, { board, lesson, subjectKey, subjectLabel, refresh, isCurrent, openAccounts }) {
    if (!host || !board.student) return;
    const { studentId, displayAlias } = board.student;
    const esc = value => window.MingshiV2Api.escapeHtml(String(value ?? ''));
    const resources = board.appointments || {};
    const assigned = (resources.assignments || []).filter(row => row.subjectKey === subjectKey);
    const current = resources.reservations?.find(row => row.lessonId === lesson.lessonId);
    if (resources.ok && !assigned.length) {
      host.innerHTML = '<h3>一对一面授预约 · ' + esc(subjectLabel) + '</h3>' + assignmentGuide();
      host.querySelector('[data-lesson-assign]').onclick = openAccounts;
      return;
    }
    if (!lesson.date || !assigned.length) {
      host.textContent = !lesson.date ? '请先给课次安排日期。' : '请使用正式教务账号登录后预约课次。';
      return;
    }
    const subject = subjectLabel + ' · 第 ' + lesson.lessonNumber + ' 节';
    const initialTeacher = assigned.find(t => t.teacherId === current?.teacherId) || assigned[0];
    const fullName = t => t.teacherName + '（' + t.teacherId + '）';
    const fmt = mins => String(Math.floor(mins/60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0');
    const dayLabel = row => row.date || ('每周' + '一二三四五六日'[Number(row.weekday)-1]);
    host.innerHTML = `<h3>一对一面授预约</h3>
      <p>${esc(displayAlias || studentId)} · ${esc(lesson.date)} · 120 分钟</p>
      <p class="booking-note">全脱产每天学习共 630 分钟，其中面授最多 3 节、合计不超过 360 分钟。</p>
      <p class="booking-note">保存时核对独立排课站已关联、已同步的时段。本机草稿和未关联人员请另行核对。</p>
      <form data-appointment>
        <label>已绑定的授课老师账号<select class="v2-select" name="teacherId" required>
          ${assigned.map(t => `<option value="${esc(t.teacherId)}"${t === initialTeacher ? ' selected' : ''}>${esc(fullName(t))}</option>`).join('')}
        </select></label>
        <div class="booking-fields"><label>开始时间<input type="time" name="startTime" class="v2-input" value="${esc(current?.startTime || '08:30')}" required max="22:00"></label>
        <label>结束时间<output name="endTime"></output></label></div>
        <p class="booking-note" role="status" data-booking-check></p>
        <p class="booking-note" data-alternatives></p>
        <div data-risk hidden>
          <label><input type="checkbox" name="special"> 已取得双方同意，申请超窗特批</label>
          <label>特批原因<input class="v2-input" name="reason" maxlength="240" placeholder="确认人按本次教务账号留痕"></label>
        </div>
        ${current?.risk?`<p class="booking-note">超窗特批 · ${esc(current.approval.approvedBy)}　${esc(current.approval.reason)}</p>`:''}
        <label>讲义署名（仅用于讲义，不更改授课关系）<input class="v2-input" name="signature" maxlength="70" value="${esc(current?.signature || initialTeacher.teacherName)}"></label>
        <div class="workbench-actions"><button type="submit" class="v2-btn v2-btn-primary">${current ? '更新预约' : '确认预约'}</button>
          ${current ? '<button type="button" class="v2-btn v2-btn-danger" data-remove-slot>删除本节预约</button>' : ''}</div>
      </form>
      <details><summary>老师不可用时段</summary>
        <p class="booking-note">对该老师的所有学员生效。请先调整已有预约，再设置不可用时段。</p>
        <div data-blocks></div>
        <form data-block>
          <label>不可用日期<input type="date" name="date" class="v2-input" required value="${esc(lesson.date)}"></label>
          <label><input type="checkbox" name="repeat"> 每周同一天重复</label>
          <div class="booking-fields">
            <label>开始时间<input type="time" name="startTime" class="v2-input" value="08:30" required></label>
            <label>结束时间<input type="time" name="endTime" class="v2-input" value="10:30" required></label>
          </div>
          <p class="booking-note" role="status" data-block-check></p>
          <button type="submit" class="v2-btn">设为不可用</button>
        </form>
      </details>
      <details data-window-editor><summary>师生可用时段与日期例外</summary>
        <form data-windows>
          <label>对象<select class="v2-select" name="role"><option value="student">当前学员</option><option value="teacher">当前授课老师</option></select></label>
          <label>每周或指定日期可用时间<textarea class="v2-input" name="windows" rows="4" placeholder="5 20:30-22:30&#10;2026-12-18 休息"></textarea></label>
          <p class="booking-note">每行写星期序号（周一为 1）或日期，再写时间。可分行添加同一天的时段。填写每周安排后，未列出的星期不可普通预约。指定日期优先，写“休息”可全天禁排。</p>
          <button class="v2-btn" type="submit">保存可用时间</button>
        </form>
      </details>
      <p role="status" aria-live="polite" data-reservation-message></p>`;
    const form = host.querySelector('[data-appointment]');
    const unavailable = host.querySelector('[data-block]');
    const message = host.querySelector('[data-reservation-message]');
    const teacher = () => assigned.find(t => t.teacherId === form.elements.teacherId.value);
    const controls = () => host.querySelectorAll('button,input,select');
    const active = () => host.isConnected && host.closest('dialog')?.open && isCurrent();
    let busy = false;
    let preflight=null,revision=0,pendingTimer;
    const risk=host.querySelector('[data-risk]');
    const alternatives=host.querySelector('[data-alternatives]');
    const editor=host.querySelector('[data-windows]');
    function rule() {
      const role=editor.elements.role.value;
      return resources.windows?.find(r=>r.role===role && r.personId===(role==='student'?studentId:teacher().teacherId));
    }
    function showRules() {
      editor.elements.windows.value=Object.entries(rule()?.windows || {}).flatMap(([key,slots])=>slots.length ?
        slots.map(slot=>key+' '+slot.start+'-'+slot.end):[key+' 休息']).join('\n');
    }
    editor.elements.role.onchange=showRules;
    showRules();
    editor.onsubmit=event=>{
      event.preventDefault();
      const windows={};
      for (const line of editor.elements.windows.value.split('\n').map(x=>x.trim()).filter(Boolean)) {
        const m=/^([1-7]|\d{4}-\d\d-\d\d)\s+(?:(\d\d:\d\d)\s*[-–至]\s*(\d\d:\d\d)|休息)$/.exec(line);
        if(!m) {message.textContent='请按示例填写，例如 5 20:30-22:30。';return;}
        windows[m[1]] ||= [];
        if (m[2]) windows[m[1]].push({start:m[2],end:m[3]});
      }
      const previous=rule();
      void write({action:'availability',teacherId:teacher().teacherId,role:editor.elements.role.value,windows,
        version:previous?.version},previous?{title:'覆盖已保存的可用时间？',detail:editor.elements.role.value==='student'?displayAlias||studentId:fullName(teacher()),accept:'确认覆盖'}:null);
    };

    function showEnd() {
      const [h, m] = form.elements.startTime.value.split(':').map(Number);
      form.elements.endTime.value = Number.isFinite(m) ? fmt(h * 60 + m + 120) : '';
    }
    const weekday = date => new Date(date + 'T00:00:00Z').getUTCDay() || 7;
    const slots = resources.reservations || [];
    const allSlots = [...slots, ...(resources.teacherBusy || [])];
    const minutes = time => Number(time.slice(0,2)) * 60 + Number(time.slice(3));
    function checkTimes(block = false) {
      const target = block ? unavailable : form;
      const status = target.querySelector(block ? '[data-block-check]' : '[data-booking-check]');
      const { startTime, endTime } = target.elements;
      const date = block ? target.elements.date.value : lesson.date;
      const start = startTime.value, end = endTime.value;
      const teacherId = teacher().teacherId;
      const weekly = block && target.elements.repeat.checked;
      const sameDay = row => weekly ? weekday(row.date) === weekday(date) : row.date === date;
      const overlaps = row => start < row.endTime && end > row.startTime;
      const staff = allSlots.filter(row => row.teacherId === teacherId && sameDay(row) && (block || row !== current));
      const student = slots.filter(row => row !== current && row.date === date);
      const blocked = (resources.unavailable || []).filter(row => row.teacherId === teacherId);
      let error = '', hint = '';
      if (!date || !start || !end || start >= end || end > '24:00') {
        error = '请选择有效日期和时间，结束须晚于开始且不跨日。';
      } else if (!block && blocked.some(row => (row.date === date || Number(row.weekday) === weekday(date)) && overlaps(row))) {
        error = '该时段老师不可用，请更换时间。';
      } else if (staff.some(overlaps)) {
        error = '同一老师在该时段已有课程，请先调整原课表。';
      } else if (block) {
        if (blocked.some(row => (weekly ? Number(row.weekday) === weekday(date) : row.date === date) &&
            row.startTime === start && row.endTime === end)) error = '该禁排时段已存在。';
      } else if (student.some(overlaps)) {
        error = '该学员在所选时段已有课程，请更换时间。';
      } else if (resources.fullTime && (student.length >= 3 ||
          student.reduce((sum,row) => sum + minutes(row.endTime) - minutes(row.startTime), 120) > 360)) {
        error = '超过全脱产单日面授上限（3 节、360 分钟）。';
      } else {
        const adjacent = row => start === row.endTime || end === row.startTime;
        const people = [staff.some(adjacent) && '老师', student.some(adjacent) && '学员'].filter(Boolean);
        if (people.length) hint = people.join('和') + '有相邻连堂，可预约，请留意换课时间。';
      }
      if (!block && resources.canPreview) {
        const clash=preflight?.conflicts?.find(c=>c.index===0 && c.hard!==false) || preflight?.conflicts?.find(c=>c.index===0);
        const soft=clash?.hard===false;
        risk.hidden=!soft;
        if (!error && (!preflight || preflight.error)) error=preflight?.error || '正在核对双方可用时段…';
        if (!error && clash && !(soft && form.elements.special.checked && form.elements.reason.value.trim())) {
          error=(clash.role==='student'?'学员':'老师')+(soft?'超出可用时段，需另行特批。':'已有占用或禁排，请改选时段。');
        }
      }
      status.hidden = !error && !hint;
      status.textContent = error || hint;
      target.querySelector('button[type=submit]').disabled = busy || Boolean(error);
      return !error;
    }
    function preview() {
      showEnd();
      if (resources.canPreview) {
        const startTime=form.elements.startTime.value,endTime=form.elements.endTime.value;
        const key=teacher().teacherId+'-'+startTime;
        if (preflight?.key!==key && startTime && endTime && endTime<='24:00') {
          clearTimeout(pendingTimer);
          const token=++revision;
          preflight=null;
          alternatives.replaceChildren();
          pendingTimer=setTimeout(async()=>{
            if (!active()) return;
            const ranges=[{startTime,endTime},...['08:30','10:30','13:30','15:30','16:00','18:30','20:30']
              .filter(t=>t!==startTime).map(t=>({startTime:t,endTime:fmt(minutes(t)+120)}))];
            try {
              const data=await window.MingshiV2Api.requestJson('/api/v1/combat/admin/lesson-reservations',{
                method:'POST',body:{action:'preview',date:lesson.date,studentId,teacherId:teacher().teacherId,ranges,
                  ...(current?{id:current.id,version:current.version,lessonId:lesson.lessonId}:{})},upgradeOnLocked:false
              });
              if (!active() || revision!==token || !Array.isArray(data.conflicts)) return;
              preflight={...data,key};
              const taken=allSlots.filter(r=>r!==current && r.date===lesson.date && (r.teacherId===teacher().teacherId || slots.includes(r)));
              const banned=(resources.unavailable||[]).filter(r=>r.teacherId===teacher().teacherId && (r.date===lesson.date || Number(r.weekday)===weekday(lesson.date)));
              for (const [i,r] of ranges.entries()) {
                if (!i || data.conflicts.some(c=>c.index===i) || [...taken,...banned].some(x=>r.startTime<x.endTime && r.endTime>x.startTime)) continue;
                const btn=document.createElement('button');
                btn.type='button';btn.className='v2-btn v2-btn-sm';btn.textContent=r.startTime+'–'+r.endTime;
                btn.onclick=()=>{form.elements.startTime.value=r.startTime;preview();};alternatives.append(btn);
              }
              if (alternatives.children.length) alternatives.prepend('双方可选时段　');
            } catch {
              if (revision!==token) return;
              preflight={error:'暂时无法核对时段，点击重试。'};
              const retry=document.createElement('button');retry.type='button';retry.textContent='重新核对';retry.onclick=preview;
              alternatives.replaceChildren(retry);
            }
            checkTimes();
          },180);
        }
      }
      checkTimes();
      checkTimes(true);
    }
    async function write(payload, confirmation) {
      if (busy || !active()) return;
      busy = true;
      controls().forEach(x => { x.disabled = true; });
      message.textContent = '';
      try {
        if (confirmation && !await window.MrxuDialogs.ask({ destructive:true, ...confirmation })) return;
        if (!active()) return;
        const result = await window.MingshiV2Api.requestJson('/api/v1/combat/admin/lesson-reservations', {
          method:'POST', body:{ ...payload, studentId, confirmed:Boolean(confirmation) }, upgradeOnLocked:false
        });
        if (!active()) return;
        const warning = result?.crossScheduleWarning;
        window.MingshiV2App?.toast?.(warning || '排课已更新。',warning ? 'warn' : 'success');
        await refresh(warning);
      } catch (error) {
        message.textContent = error.message || '未能保存，原排课已保留。';
      } finally {
        busy = false;
        controls().forEach(x => { x.disabled = false; });
        preview();
      }
    }
    function blocks() {
      const entries = (resources.unavailable || []).filter(row => row.teacherId === teacher().teacherId);
      const list = host.querySelector('[data-blocks]');
      list.replaceChildren();
      if (!entries.length) list.textContent = '尚未设置不可用时段。';
      for (const row of entries) {
        const label = dayLabel(row) + ' ' + row.startTime + '–' + row.endTime;
        const item = document.createElement('p');
        item.textContent = label + ' ';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'v2-btn v2-btn-sm';
        btn.textContent = '解除限制';
        btn.onclick = () => write({ action:'unblock', id:row.id, version:row.version, teacherId:row.teacherId }, {
          title:'解除不可用时段？', detail:teacher().teacherName + ' · ' + label + ' 将恢复为可预约时段，适用于所有学员。', accept:'确认解除'
        });
        item.append(btn);
        list.append(item);
      }
    }
    form.elements.teacherId.onchange = () => { form.elements.signature.value = teacher().teacherName; blocks(); showRules(); preview(); };
    for (const target of [form, unavailable]) {
      target.oninput = () => { message.textContent = ''; preview(); };
      target.onchange = preview;
    }
    form.onsubmit = event => {
      event.preventDefault();
      showEnd();
      if (!checkTimes()) return;
      void write({ action:'save', lessonId:lesson.lessonId, teacherId:teacher().teacherId, date:lesson.date,
        startTime:form.elements.startTime.value, endTime:form.elements.endTime.value,
        signature:form.elements.signature.value.trim(), id:current?.id, version:current?.version,
        override:!risk.hidden && form.elements.special.checked, reason:form.elements.reason.value.trim() },
        current || !risk.hidden ? {title:current?'覆盖已保存的课次？':'确认超窗特批？',
        detail:[displayAlias||studentId,subject,fullName(teacher()),lesson.date,form.elements.startTime.value+'–'+form.elements.endTime.value,
          !risk.hidden ? '超窗特批 · '+form.elements.reason.value : '原时段将释放。'].join(' · '),accept:current?'保存调课':'确认特批'}:null);
    };
    host.querySelector('[data-remove-slot]')?.addEventListener('click', () => {
      void write({ action:'remove', id:current.id, lessonId:lesson.lessonId, teacherId:current.teacherId, version:current.version }, {
        title:'删除本节预约？', accept:'确认删除',
        detail:[displayAlias || studentId,subject,current.teacherName,current.date,current.startTime+'–'+current.endTime].join(' · ') +
          '。将释放老师与学员的时段，保留学习计划和课次。'
      });
    });
    unavailable.onsubmit = event => {
      event.preventDefault();
      if (!checkTimes(true)) return;
      const date = unavailable.elements.date.value;
      void write({ action:'block', teacherId:teacher().teacherId,
        ...(unavailable.elements.repeat.checked ? {weekday:new Date(date+'T00:00:00Z').getUTCDay() || 7} : { date }),
        startTime:unavailable.elements.startTime.value, endTime:unavailable.elements.endTime.value });
    };
    preview();
    blocks();
  }

  window.MrxuReservations = { mount, assignmentGuide };
})();

;
/* frontend/modules/module-admin.js */
// 考点消灯｜自主提分规划与学习效果检测系统 (mrxu.uk) · 管理员/规划师后台【按科聚合派单台 & 激活码管理台】(/#admin)
(() => {
  'use strict';

  const esc = s => window.MingshiV2Api?.escapeHtml?.(s) ?? String(s ?? '');
  const family = () => window.MingshiV2Components?.FamilyBinding;
  const studentProfile = () => window.MingshiV2Components?.AdminStudentProfile;
  const skeleton = (label, rows) => window.MrxuStaffConsole?.skeleton(label, rows) || `<p role="status">${label}</p>`;
  let warmUsers = null;

  const scenes = {
    junior_burst: '初中单科爆破',
    senior_burst: '高中单科爆破',
    senior_full: '高中全脱产',
    art_full: '艺考生全脱产',
    zhongkao_full: '中考冲刺全脱产',
    online_member: '线上自主提分与学习效果检测',
    qbank_practice: '九维题库刷题'
  };
  const subjects = {
    cn: '语文', math: '数学', en: '英语', hist: '历史', geo: '地理',
    politics: '政治', phys: '物理', chem: '化学', bio: '生物'
  };
  const localUi = {
    activeTab: 'today',
    assetTab: 'summary',
    workbench: null,
    workbenchError: '',
    workbenchLoading: false,
    subjectFilter: 'all',
    categoryFilter: 'all',
    loadingBoard: false,
    boardData: null,
    selectedNodeIds: new Set(),
    teacherName: '授课老师',
    lastDispatchResult: null,

    users: [],
    usersLoaded: false,
    usersLoading: false,
    usersQuery: '',
    usersHasMore: false,
    lessonStudents: [],
    lessonAssignmentsAvailable: null,
    lessonStudentsLoaded: false,
    lessonStudentsLoading: false,
    lessonQuery: '',
    lessonStudentId: '',
    lessonSubject: 'all',
    lessonBoard: null,
    lessonRequest: 0,
    lessonLoading: false,
    lessonError: ''
  };

  function isAdmin() {
    return Boolean(window.MingshiV2Api?.isLoggedIn?.() && window.MingshiV2Api?.getRole?.() === 'admin');
  }

  function adminOwner() {
    const session = window.MingshiV2Api.getSessionAuth();
    return session?.accountId || session?.studentId;
  }

  let jingjiangProbe;
  let jingjiangWorkspace;
  let manualEditor;
  let insertAnchor;
  function directInsert(host) {
    if(!insertAnchor||!host?.openAt)return;
    const anchor=insertAnchor;insertAnchor=null;
    void host.openAt(anchor);
  }


  function mountManualEditor(rootEl) {
    const host = rootEl.querySelector('[data-admin-manual-question]');
    if (!host) return;
    // Keep an unfinished entry in memory across workbench tabs for this administrator only.
    if (manualEditor) {
      host.replaceWith(manualEditor);directInsert(manualEditor);
      return;
    }
    manualEditor = host;
    host.innerHTML = skeleton('正在加载录入工作区', 2);
    void import('/frontend/components/admin-manual-question.js?v=sha256-c946d48d96c96d9eb2b8').then(({ mountManualQuestion }) => {
      if (host !== manualEditor) return;
      return mountManualQuestion(host, window.MingshiV2Api, () => void loadWorkbench(rootEl)).then(()=>directInsert(host));
    }).catch(() => {
      if (host !== manualEditor) return;
      host.innerHTML = '<p role="alert">录入工作区加载失败。</p><button type="button" class="v2-btn">重新加载</button>';
      host.querySelector('button').onclick = () => { manualEditor = null; mountManualEditor(rootEl); };
    });
  }

  function jingjiangRoute() {
    return window.location.pathname === '/admin' && new URLSearchParams(window.location.search).get('jingjiang') === '1';
  }

  function verifyJingjiangAccess() {
    const api = window.MingshiV2Api;
    if (!isAdmin() || api.getSessionAuth()?.trial) return Promise.resolve(false);
    const owner = adminOwner();
    if (!jingjiangProbe || jingjiangProbe.owner !== owner || jingjiangProbe.expires < Date.now()) {
      jingjiangProbe = { owner, expires: Date.now() + 15000,
        promise: api.requestJson('/api/admin/senior-math-jingjiang/access', { cache: 'no-store', upgradeOnLocked: false })
          .then(response => response.ok === true && response.role === 'admin').catch(() => false) };
    }
    return jingjiangProbe.promise;
  }

  function disposeJingjiang() {
    jingjiangWorkspace?.dispose?.();
    jingjiangWorkspace = null;
  }

  function navigateJingjiang(rootEl, opening) {
    if (!isAdmin() || window.MingshiV2Api.getSessionAuth()?.trial) return;
    const url = new URL('/admin', location.origin);
    if (opening) url.searchParams.set('jingjiang', '1');
    url.hash = '/admin';
    history.pushState(null, '', url.pathname + url.search + url.hash);
    render(rootEl, window.MingshiV2Store.getState());
  }

  function mountJingjiang(rootEl) {
    const owner = adminOwner();
    if (jingjiangWorkspace?.root === rootEl && jingjiangWorkspace.owner === owner && rootEl.contains(jingjiangWorkspace.host)) return;
    disposeJingjiang();
    const host = document.createElement('div');
    host.setAttribute('data-admin-jingjiang-workspace', '');
    host.innerHTML = skeleton('正在验证管理员权限', 2);
    rootEl.replaceChildren(host);
    const entry = { root: rootEl, host, owner };
    jingjiangWorkspace = entry;
    const current = () => jingjiangWorkspace === entry && host.isConnected && jingjiangRoute() && isAdmin() && adminOwner() === owner;
    const close = () => navigateJingjiang(rootEl, false);
    const failed = message => {
      if (!current()) return;
      const notice = document.createElement('p');
      notice.setAttribute('role', 'alert');
      notice.textContent = message;
      const back = document.createElement('button');
      back.type = 'button';
      back.className = 'v2-btn';
      back.textContent = '返回教务工作台';
      back.addEventListener('click', close);
      host.replaceChildren(notice, back);
    };
    void verifyJingjiangAccess().then(allowed => {
      if (!current()) return;
      if (!allowed) { failed('管理员权限暂不可用，请返回后重新登录或稍后重试。'); return; }
      return import('/public/js/admin-senior-math-jingjiang.js?v=sha256-83eed006256b4eacb025').then(module => {
        if (current()) entry.dispose = module.mountSeniorMathJingjiang(host, { api: window.MingshiV2Api,close,
          addAfter(anchor){
            if(!current())return;
            insertAnchor=anchor;
            localUi.activeTab='inventory';
            localUi.assetTab='manual';
            close();
          }
        });
      });
    }).catch(() => failed('讲义页面暂时无法加载，请返回后重试。'));
  }

  function bindJingjiangEntry(rootEl) {
    const adminTools = rootEl.querySelector('.staff-admin-head .staff-tools');
    if (!adminTools) return;
    const owner = adminOwner();
    void verifyJingjiangAccess().then(allowed => {
      if (!allowed || !adminTools.isConnected || !isAdmin() || adminOwner() !== owner || window.MingshiV2Api.getSessionAuth()?.trial) return;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'v2-btn';
      button.setAttribute('data-admin-jingjiang-open', '');
      button.textContent = '高中数学精品 · 内容预览';
      button.addEventListener('click', () => navigateJingjiang(rootEl, true), { once: true });
      adminTools.prepend(button);
    });
  }

  function prefetchUsers(root) {
    const owner = adminOwner();
    window.MrxuStaffConsole?.idle(() => {
      if (!root.isConnected || root.dataset.activeModule !== 'admin' || !isAdmin() || adminOwner() !== owner ||
          warmUsers || localUi.usersLoaded || localUi.usersLoading || localUi.lessonStudentsLoading || localUi.lessonStudentsLoaded) return;
      const entry = { owner, expires: Date.now() + 15000 };
      warmUsers = entry;
      entry.promise = window.MingshiV2Api.fetchAdminUsers('', 0).catch(() => null);
    });
  }

  async function fetchUsers(query, offset = 0) {
    if (!query && !offset && warmUsers?.owner === adminOwner() && warmUsers.expires > Date.now()) {
      const { promise } = warmUsers;
      warmUsers = null;
      const result = await promise;
      if (result) return result;
    }
    return window.MingshiV2Api.fetchAdminUsers(query, offset);
  }

  const assignedCategory = account => account?.learnerCategory || account?.userScene;

  function categoryOptions(selected) {
    return Object.entries(scenes).map(([key, label]) => `<option value="${key}"${key === selected ? ' selected' : ''}>${label}</option>`).join('');
  }

  function subjectBindings(field, category, selected = []) {
    if (!category) return '';
    const band = ['junior_burst','zhongkao_full'].includes(category) ? 'junior' : category === 'art_full' ? 'art' : 'senior';
    const current = selected.length || category !== 'junior_burst' ? selected : ['math'];
    return window.MingshiEnrolledSubjects.markup(band, current, field);
  }

  const perSubjectNodes=new Map();
  function preserveSelected() {
    const actor=window.MingshiV2Api.getSessionAuth?.()?.accountId||'';
    for(const row of (localUi.boardData?.aggregatedNodes||[])){
      const key=[actor,localUi.categoryFilter,row.subjectKey].join('|');
      if(!perSubjectNodes.has(key))perSubjectNodes.set(key,new Set());
      const nodes=perSubjectNodes.get(key);
      if(localUi.selectedNodeIds.has(row.nodeId))nodes.add(row.nodeId);
      else if(localUi.subjectFilter!=='all')nodes.delete(row.nodeId);
    }
  }

  async function loadDispatchBoard(rootEl) {
    if (!isAdmin()) return;
    const subject = localUi.subjectFilter;
    const category = localUi.categoryFilter;
    localUi.loadingBoard = true;
    renderContent(rootEl, window.MingshiV2Store.getState());
    try {
      const board = await window.MingshiV2Api.fetchAdminDispatchBoard(subject, 'all', category);
      if (subject === localUi.subjectFilter && category === localUi.categoryFilter){
        localUi.boardData=board;
        const actor=window.MingshiV2Api.getSessionAuth?.()?.accountId||'';
        const previous=perSubjectNodes.get([actor,category,subject].join('|'));
        const kept=previous||localUi.selectedNodeIds;
        localUi.selectedNodeIds=new Set((board.aggregatedNodes||[]).filter(row=>kept.has(row.nodeId)).map(row=>row.nodeId));
      }
    } catch (err) {
      window.MingshiV2App?.toast?.(err.message || '加载红灯派单台失败', 'warn');
    } finally {
      if (subject === localUi.subjectFilter && category === localUi.categoryFilter) {
        localUi.loadingBoard = false;
        renderContent(rootEl, window.MingshiV2Store.getState());
      }
    }
  }

  async function loadUsers(rootEl, append = false) {
    if (!isAdmin() || localUi.usersLoading) return;
    const owner = adminOwner();
    const offset = append ? localUi.users.length : 0;
    localUi.usersLoading = true;
    renderContent(rootEl, window.MingshiV2Store.getState());
    try {
      const data = await fetchUsers(localUi.usersQuery, offset);
      if (!isAdmin() || adminOwner() !== owner) return;
      localUi.users = append ? [...localUi.users, ...data.users] : data.users;
      localUi.usersHasMore = data.hasMore;
      localUi.usersLoaded = true;
    } catch (err) {
      if (adminOwner() === owner) window.MingshiV2App?.toast?.(err.message || '学员列表加载失败', 'warn');
    } finally {
      if (adminOwner() === owner) {
        localUi.usersLoading = false;
        if (rootEl.isConnected && localUi.activeTab === 'users') renderContent(rootEl, window.MingshiV2Store.getState());
      }
    }
  }

  function renderUsers() {
    return `
      <div class="scene-actions"><a href="/admin#direct-grant" class="v2-btn v2-btn-primary">极速建档授权</a><button type="button" class="v2-btn" data-adm-tab="codes">会员等级与激活码管理</button></div>
      <section class="v2-card">
        <h3 class="v2-card-title">学员管理</h3>
        <form id="admUserSearchForm" class="v2-filter-row">
          <input type="search" name="query" class="v2-input" value="${esc(localUi.usersQuery)}" aria-label="搜索学员" placeholder="姓名或学员编号">
          <button class="v2-btn v2-btn-sm" data-staff-icon="search" data-staff-tool ${localUi.usersLoading ? 'disabled' : ''}>搜索</button>
        </form>
        <div style="overflow-x:auto;margin-top:12px;">
          <table class="v2-table">
            <thead><tr><th>学员</th><th>教学类别</th><th>报名授权科目</th><th>目标分</th><th>家庭绑定码</th><th>操作</th></tr></thead>
            <tbody>
              ${localUi.users.map(user => `
                <tr data-adm-user="${esc(user.studentId)}">
                  <td><strong>${esc(user.displayAlias || '学员')}</strong><div>${esc(user.studentId)}</div>
                    <span class="v2-badge blue">${esc(user.categoryLabel || scenes[assignedCategory(user)] || '待分类')}</span></td>
                  <td><select class="v2-select" data-adm-user-scene aria-label="${esc(user.displayAlias || '学员')}的教学类别">
                    ${categoryOptions(assignedCategory(user))}
                  </select></td>
                  <td data-adm-user-binding>${subjectBindings('data-adm-user-subjects', assignedCategory(user), user.subjectKeys || [])}</td>
                  <td><input type="number" class="v2-input" min="1" max="750" step="1" value="${Number(user.targetScore || 400)}"
                    data-adm-target aria-label="${esc(user.displayAlias || '学员')}的目标分" style="width:88px"></td>
                  <td data-adm-family-code>未生成</td>
                  <td><div class="v2-filter-row">
                    ${studentProfile()?.actions(user.studentId) || ''}
                    <button type="button" class="v2-btn v2-btn-sm" data-adm-user-hotspots data-staff-icon="circle-help" data-staff-tool>查看卡壳提问</button>
                    <button type="button" class="v2-btn v2-btn-sm" data-adm-user-membership data-staff-icon="shield-check" data-staff-tool>会员权益</button>
                    ${window.MingshiV2Modules.ModuleAdminAccounts?.parentLinkMarkup?.() || ''}
                    <button type="button" class="v2-btn v2-btn-primary v2-btn-sm" data-adm-save-user data-staff-icon="check" data-staff-tool data-staff-tone="success">保存</button>
                  </div></td>
                </tr>
              `).join('') || `<tr><td colspan="6">${localUi.usersLoading ? skeleton('正在加载学员') : '没有符合条件的学员'}</td></tr>`}
            </tbody>
          </table>
        </div>
        ${localUi.usersHasMore ? `<button type="button" id="admMoreUsersBtn" class="v2-btn v2-btn-sm" ${localUi.usersLoading ? 'disabled' : ''}>加载更多</button>` : ''}
      </section>
    `;
  }

  function openUserHotspots(rootEl, studentId, opener) {
    if (!isAdmin() || !rootEl.isConnected) return;
    const student = localUi.users.find(user => user.studentId === studentId);
    const deepTutor = window.MingshiV2Modules.ModuleDeepTutor;
    if (!student || !deepTutor) return;
    const dialog = document.createElement('dialog');
    dialog.className = 'workbench-drawer';
    dialog.dataset.wyjDrawer = '';
    dialog.setAttribute('aria-labelledby', 'adminDeepTutorStudentTitle');
    dialog.innerHTML = `<header class="workbench-page-head">
      <h2 id="adminDeepTutorStudentTitle">${esc(student.displayAlias || '学员')}</h2>
      <button type="button" class="v2-btn" data-wyj-drawer-close data-staff-icon="x" data-staff-tool autofocus>关闭</button>
    </header><div data-adm-deeptutor-hotspots></div>`;
    rootEl.append(dialog);
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    window.WYJMotion.openDrawer(dialog, opener);
    deepTutor.renderHotspots(dialog.querySelector('[data-adm-deeptutor-hotspots]'), studentId);
  }

  async function loadLessonStudents(rootEl) {
    if (!isAdmin() || localUi.lessonStudentsLoading) return;
    const owner = adminOwner();
    localUi.lessonStudentsLoading = true;
    localUi.lessonError = '';
    renderContent(rootEl, window.MingshiV2Store.getState());
    try {
      const [result, assignments] = await Promise.all([
        fetchUsers(localUi.lessonQuery),
        window.MingshiV2Api.requestJson?.('/api/v1/combat/admin/lesson-assignment-status',
          { upgradeOnLocked:false }).catch(() => null)
      ]);
      if (!isAdmin() || adminOwner() !== owner) return;
      localUi.lessonAssignmentsAvailable = assignments?.available ?? null;
      localUi.lessonStudents = result.users || [];
      localUi.lessonStudentsLoaded = true;
    } catch (error) {
      if (adminOwner() === owner) localUi.lessonError = error.message || '学员列表加载失败。';
    } finally {
      if (adminOwner() === owner) {
        localUi.lessonStudentsLoading = false;
        if (rootEl.isConnected && localUi.activeTab === 'lessons') renderContent(rootEl, window.MingshiV2Store.getState());
      }
    }
  }

  async function loadLessonBoard(rootEl, { clear = false, warning = '' } = {}) {
    const studentId = localUi.lessonStudentId;
    if (!studentId || !isAdmin()) return;
    const owner = adminOwner();
    const request = ++localUi.lessonRequest;
    const isCurrent = () => isAdmin() && adminOwner() === owner &&
      studentId === localUi.lessonStudentId && request === localUi.lessonRequest;
    localUi.lessonLoading = true;
    localUi.lessonError = '';
    if (clear) localUi.lessonBoard = null;
    renderContent(rootEl, window.MingshiV2Store.getState());
    try {
      const board = await window.MingshiV2Api.fetchAdminLessonBoard(studentId);
      if (isCurrent()) localUi.lessonBoard = { ...board, crossScheduleWarning:warning };
    } catch (error) {
      if (isCurrent()) localUi.lessonError = error.message || '排课数据读取失败。';
    } finally {
      if (isCurrent()) {
        localUi.lessonLoading = false;
        if (rootEl.isConnected && localUi.activeTab === 'lessons') renderContent(rootEl, window.MingshiV2Store.getState());
      }
    }
  }

  function refreshStudentProfile(rootEl, { studentId, removed }) {
    warmUsers = null;
    localUi.boardData = null;
    localUi.usersLoaded = localUi.lessonStudentsLoaded = false;
    const selected = localUi.lessonStudentId === studentId;
    if (removed) {
      localUi.users = localUi.users.filter(student => student.studentId !== studentId);
      localUi.lessonStudents = localUi.lessonStudents.filter(student => student.studentId !== studentId);
      if (selected) {
        localUi.lessonStudentId = '';
        localUi.lessonSubject = 'all';
        localUi.lessonBoard = null;
        localUi.lessonLoading = false;
        localUi.lessonRequest++;
      }
    }
    if (selected && !removed) localUi.lessonBoard = null;
    if (localUi.activeTab === 'users') void loadUsers(rootEl);
    if (localUi.activeTab === 'lessons') {
      void loadLessonStudents(rootEl);
      if (selected && !removed) void loadLessonBoard(rootEl, { clear: true });
    }
    if (localUi.activeTab === 'accounts' || localUi.activeTab === 'direct') {
      localUi.workbench = null;
      return;
    }
    void loadWorkbench(rootEl);
  }

  function lessonSubject(lesson) {
    return lesson.subjectKey || lesson.subject;
  }

  function lessonNumber(lesson) {
    return lesson.lessonNumber ?? lesson.courseOrder ?? lesson.lessonIndex ?? '—';
  }

  function lessonCompleted(lesson) {
    return Boolean(lesson.completedAt || ['done', 'completed'].includes(lesson.status));
  }

  function nextPendingLesson(lessons) {
    return lessons.find(lesson => lesson.date && !lessonCompleted(lesson)) || lessons.find(lesson => !lessonCompleted(lesson));
  }

  function renderLessonBoard() {
    const board = localUi.lessonBoard;
    const lessons = board?.lessons || [];
    const plans = (board?.plans || []).map(row => row.plan || row);
    const subjectKeys = [...new Set([...plans.map(plan => lessonSubject(plan)), ...lessons.map(lessonSubject)].filter(Boolean))];
    const firstBySubject = new Map();
    for (const lesson of lessons) {
      const key = lessonSubject(lesson);
      const previous = firstBySubject.get(key);
      if (!previous || Number(lessonNumber(lesson)) < Number(lessonNumber(previous))) firstBySubject.set(key, lesson);
    }
    const visibleLessons = lessons.filter(lesson => localUi.lessonSubject === 'all' || lessonSubject(lesson) === localUi.lessonSubject);
    const next = nextPendingLesson(visibleLessons);
    const students = [...localUi.lessonStudents];
    if (board?.student && !students.some(student => student.studentId === board.student.studentId)) students.unshift(board.student);
    return `<section class="v2-card" aria-label="教务总控与排课台">
      <h3 class="v2-card-title">教务总控与排课台</h3>
      ${localUi.lessonAssignmentsAvailable === false || (board?.appointments?.ok && !board.appointments.assignments?.length)
        ? window.MrxuReservations?.assignmentGuide?.() || '' : ''}
      <button type="button" class="v2-btn v2-btn-sm" data-admin-art-mock="catalog" data-staff-icon="clipboard-list">布置阶段模考</button>
      <form data-adm-lesson-search class="v2-filter-row">
        <input type="search" name="query" class="v2-input" aria-label="搜索排课学员" placeholder="姓名或学员编号" value="${esc(localUi.lessonQuery)}">
        <button class="v2-btn v2-btn-sm" data-staff-icon="search" data-staff-tool ${localUi.lessonStudentsLoading ? 'disabled' : ''}>搜索学员</button>
      </form>
      <div class="v2-filter-row" style="margin-top:12px;">
        ${students.length ? `<label>学员 <select class="v2-select" data-adm-lesson-student>
          <option value="">选择学员</option>${students.map(student => `<option value="${esc(student.studentId)}"${student.studentId === localUi.lessonStudentId ? ' selected' : ''}>${esc(student.displayAlias || student.studentId)}</option>`).join('')}
        </select></label>` : `<span role="status">${localUi.lessonStudentsLoading ? '正在读取学员' : '暂无匹配的学员'}</span>`}
        <button type="button" class="v2-btn v2-btn-sm" data-adm-lesson-refresh data-staff-icon="refresh-cw" data-staff-tool ${!localUi.lessonStudentId || localUi.lessonLoading ? 'disabled' : ''}>刷新排课</button>
        ${studentProfile()?.actions(localUi.lessonStudentId) || ''}
        <a class="v2-btn v2-btn-sm" href="https://lesson.mrxu.uk/?studentId=${encodeURIComponent(localUi.lessonStudentId || '')}" target="_blank" rel="noopener">打开独立排课台</a>
      </div>
      ${localUi.lessonError ? `<p role="alert">${esc(localUi.lessonError)}</p>` : ''}
      ${board?.crossScheduleWarning ? `<p role="alert">${esc(board.crossScheduleWarning)}</p>` : ''}
      ${localUi.lessonLoading && !board ? skeleton('正在读取学员课表') : ''}
      ${!localUi.lessonLoading && board?.student?.studentId === localUi.lessonStudentId ? '<div data-adm-deeptutor-hotspots></div>' : ''}
      ${board ? '<div data-adm-plan-review></div>' : ''}
      ${board ? `<div style="overflow-x:auto;margin-top:12px;">
        <p>全脱产每日总学习预算 630 分钟，面授上限 3 节且合计不超过 360 分钟。选择「办理课次」预约授课老师和时段。</p>
        <table class="v2-table" data-adm-lesson-subject-summary>
          <caption>分科面授课时 · 每节 2 小时</caption>
          <thead><tr><th>科目</th><th>起步分 → 目标分</th><th>计划</th><th>待约</th><th>已约</th><th>完成</th><th>本科下一节</th></tr></thead>
          <tbody>${subjectKeys.map(key => {
            const plan = plans.find(row => lessonSubject(row) === key);
            const subjectLessons = lessons.filter(lesson => lessonSubject(lesson) === key);
            const nextForSubject = nextPendingLesson(subjectLessons);
            const score = plan?.startScore != null && plan?.targetScore != null ? `${Math.round(plan.startScore)} → ${Math.round(plan.targetScore)}` : '—';
            const pending=subjectLessons.filter(row=>!lessonCompleted(row));
            const reserved=pending.filter(row=>board.appointments?.reservations?.some(r=>r.lessonId===row.lessonId &&
              r.date===row.date && r.teacherId && r.startTime && r.endTime)).length;
            const forecast = subjectLessons.length;
            return `<tr><th scope="row">${esc(subjects[key] || key)}</th><td>${esc(score)}</td><td>${esc(forecast)} 节</td><td>${pending.length-reserved} 节</td><td>${reserved} 节</td>
              <td>${subjectLessons.filter(lessonCompleted).length} 节</td><td>${nextForSubject ? `第 ${esc(lessonNumber(nextForSubject))} 节 · ${esc(nextForSubject.date || '待安排')}` : '—'}</td></tr>`;
          }).join('') || '<tr><td colspan="7">该学员尚未保存带面授的学习计划。</td></tr>'}</tbody>
        </table></div>
        <div class="v2-filter-row" style="margin-top:12px;">
          <label>查看科目 <select class="v2-select" data-adm-lesson-subject><option value="all">全部科目</option>
            ${subjectKeys.map(key => `<option value="${esc(key)}"${key === localUi.lessonSubject ? ' selected' : ''}>${esc(subjects[key] || key)}</option>`).join('')}
          </select></label>
          ${next ? `<span class="v2-badge blue">当前待上 · ${esc(next.subjectLabel || subjects[lessonSubject(next)] || lessonSubject(next))}第 ${esc(lessonNumber(next))} 节 · ${esc(next.date || '待安排')}</span>` : ''}
        </div>
        <div style="overflow-x:auto;margin-top:12px;"><table class="v2-table" data-adm-lesson-sequence>
          <thead><tr><th>课程</th><th>日期</th><th>本节考点</th><th>状态</th><th>操作</th></tr></thead>
          <tbody>${visibleLessons.map(lesson => {
            const id = esc(lesson.lessonId);
            const completed = lessonCompleted(lesson);
            const booked = board.appointments?.reservations?.find(slot => slot.lessonId === lesson.lessonId);
            const topics = lesson.topics || [];
            return `<tr data-adm-lesson="${id}"><th scope="row">${esc(lesson.subjectLabel || subjects[lessonSubject(lesson)] || lessonSubject(lesson))} · 第 ${esc(lessonNumber(lesson))} 节</th>
              <td>${esc(lesson.date || '待安排')}${booked
                ? '<br>' + esc(booked.startTime + '–' + booked.endTime) + '<br>已绑定 ' + esc(booked.teacherName) + ' · 讲义署名 ' + esc(booked.signature || booked.teacherName)
                : completed ? '' : '<br>时段待预约'}</td><td>${esc(topics.map(topic => topic.nodeTitle || topic.nodeId).join('、') || '见讲义')}</td>
              <td><span class="v2-badge ${completed ? 'green' : lesson.status === 'overdue' ? 'red' : lesson === next ? 'yellow' : 'gray'}">${completed ? '已完成' : booked ? '已约' : '待约'}${!completed && lesson.status === 'overdue' ? ' · 逾期' : ''}</span></td>
              <td><div class="v2-filter-row">
                <button type="button" class="v2-btn v2-btn-sm" data-adm-lesson-operations data-staff-icon="folder-open" data-staff-tool${board.student?.learnerCategory === 'art_full' && lesson === firstBySubject.get(lessonSubject(lesson)) ? ' data-adm-lesson-kickoff' : ''}>办理课次</button>
              </div></td></tr>`;
          }).join('') || '<tr><td colspan="5">当前范围暂无面授课次。</td></tr>'}</tbody></table></div>` : '<p>选择学员后查看该学员已保存的面授安排。</p>'}
    </section>`;
  }

  function lessonQuestionHtml(question, index, { teaching = false, print = false } = {}) {
    const options = (question.options || []).map(option => `<li>${esc(typeof option === 'string'
      ? option : [option.label, option.text || option.content].filter(Boolean).join('. '))}</li>`);
    const diagram = question.diagramSvg ? `<img src="data:image/svg+xml,${encodeURIComponent(question.diagramSvg)}" alt="原题配图" style="max-width:100%;height:auto">` : '';
    const answer = question.answer ? `<p><b>参考答案</b> ${esc(question.answer)}</p>` : '';
    const analysis = teaching ? window.MingshiV2NineDimensions?.render(question, { print }) || (question.deepStudy?.sections || []).map(section =>
      `<h5>${esc(section.heading)}</h5><p style="white-space:pre-wrap;">${esc(section.body)}</p>`).join('') : '';
    const fallback = !analysis && question.analysis ? `<p style="white-space:pre-wrap;">${esc(question.analysis)}</p>` : '';
    return `<article style="margin:10px 0 16px;padding:10px;border:1px solid #E2E8F0;border-radius:8px;">
      <p><b>第 ${index + 1} 题</b> ${esc(question.stem)}</p>${options.length ? `<ol>${options.join('')}</ol>` : ''}${diagram}
      ${teaching ? `${answer}${analysis || fallback}` : `<p style="min-height:30px;border-bottom:1px solid #CBD5E1;">作答</p>
        ${answer ? `<details ${print ? 'open' : ''}><summary>授课老师参考答案与讲评</summary>${answer}${fallback}</details>` : ''}`}
    </article>`;
  }

  function lessonHandoutHtml(handout, print = false) {
    const units = handout.units || [];
    const gap = text => `<p style="color:#92400E;">${esc(text)}</p>`;
    const block = (title, material) => `<section style="padding:12px 0;border-top:1px solid #CBD5E1;">
      <h4>${esc(title)}</h4>${material}</section>`;
    const materialBySegment = {
      warmup: `<p>回顾本节考点的核心概念、使用条件和待解答的卡点。</p><ol>${units.map(unit => `<li>${esc(unit.nodeTitle)} · 卡点记录 ____________________</li>`).join('')}</ol>`,
      inClass: units.map(unit => block(unit.nodeTitle, `${(unit.conceptCard?.blocks || []).map(row =>
        `<h5>${esc(row.label)}</h5><p style="white-space:pre-wrap;">${esc(row.text || (row.lines || []).join('\n'))}</p>`).join('')}
        ${unit.motherMissing ? gap('本节未绑定可用的已审核母题，按现有教材定位与概念材料讲解。') : ''}
        ${unit.nineDimensionMissing ? gap('部分母题未存完整九维，以下展示题库已存的原始解析。') : ''}
        ${unit.motherQuestions.map((question, index) => lessonQuestionHtml(question, index, { teaching: true, print })).join('')}
        ${unit.inClassVariants.map((question, index) => lessonQuestionHtml(question, unit.motherQuestions.length + index, { print })).join('')}`)).join('')
        + (handout.phaseCoverage?.inClass?.missing ? gap(`课堂题库缺口 ${handout.phaseCoverage.inClass.missing} 道。`) : ''),
      acceptance: units.map(unit => block(unit.nodeTitle,
        unit.acceptanceQuestions.map((question, index) => lessonQuestionHtml(question, index, { print })).join('')
        + (unit.revisit ? '<p>本节为已列考点复盘，沿用原验收口径。</p>' : '')
        + (unit.acceptanceMissing ? gap(`本考点缺 ${unit.acceptanceMissing} 道已绑定的真实验收题，缺口不计正确率。`) : ''))).join(''),
      homework: `<ul>${units.map(unit => `<li>${esc(unit.nodeTitle)} · ${esc(unit.page ? `教材第 ${unit.page} 页` : (unit.chapterTitle || '见考点目录'))} · ${unit.homeworkQuestions.length} 道课后题</li>`).join('')}</ul>
        ${units.filter(unit => unit.homeworkQuestions.length || unit.reviewQuestions?.length).map(unit => block(unit.nodeTitle,
          `${unit.homeworkQuestions.length ? '<h5>课后巩固</h5>' : ''}${unit.homeworkQuestions.map((question, index) => lessonQuestionHtml(question, index, { print })).join('')}
            ${unit.reviewQuestions?.length ? '<h5>错题复习</h5>' : ''}${(unit.reviewQuestions || []).map((question, index) => lessonQuestionHtml(question, index, { print })).join('')}`)).join('')}
        ${handout.phaseCoverage?.homework?.missing ? gap(`课后题库缺口 ${handout.phaseCoverage.homework.missing} 道。`) : ''}
        ${handout.phaseCoverage?.review?.missing ? gap(`复习题库缺口 ${handout.phaseCoverage.review.missing} 道。`) : ''}`
    };
    return (handout.segments || []).map(segment => `<section style="margin:12px 0 22px;">
      <h3>${esc(segment.clock)} · ${esc(segment.title)}</h3>${materialBySegment[segment.key] || ''}</section>`).join('');
  }

  function openLessonPreview(handout, payload, opener) {
    const api = window.MingshiV2Api;
    const dialog = document.createElement('dialog');
    dialog.className = 'workbench-drawer workbench-lesson-preview';
    dialog.dataset.wyjDrawer = '';
    dialog.setAttribute('aria-labelledby', 'adminLessonPreviewTitle');
    const subtitle = `${handout.displayName} · ${handout.subjectLabel} · 授课老师 ${handout.teacherName}${handout.date ? ` · ${handout.date}` : ''}`;
    dialog.innerHTML = `<h2 id="adminLessonPreviewTitle">${esc(handout.title)}</h2><p>${esc(subtitle)}</p>
      <div class="v2-filter-row" style="margin:10px 0;">
        <button type="button" class="v2-btn v2-btn-sm" data-adm-lesson-print data-staff-icon="printer" data-staff-tool>打印 / 保存 PDF</button>
        <button type="button" class="v2-btn v2-btn-sm" data-adm-lesson-preview-word data-staff-icon="file-down" data-staff-tool>下载 Word</button>
        <button type="button" class="v2-btn v2-btn-sm" data-wyj-drawer-close data-staff-icon="x" data-staff-tool autofocus>关闭</button>
      </div>${lessonHandoutHtml(handout)}`;
    document.body.append(dialog);
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    dialog.querySelector('[data-adm-lesson-print]').addEventListener('click', () => api.printHtmlDocument({
      title: handout.title, subtitle, htmlBody: lessonHandoutHtml(handout, true)
    }));
    dialog.querySelector('[data-adm-lesson-preview-word]').addEventListener('click', async event => {
      const button = event.currentTarget;
      button.disabled = true;
      try { await api.downloadAdminLessonDocx(payload, `${handout.title}.docx`); }
      catch (error) { window.MingshiV2App?.toast?.(error.message || 'Word 下载失败。', 'warn'); }
      finally { button.disabled = false; }
    });
    window.WYJMotion.openDrawer(dialog, opener);
    window.MingshiV2App?.renderMath?.(dialog);
  }

  function bindLessonBoard(rootEl) {
    const store = window.MingshiV2Store;
    rootEl.querySelector('[data-lesson-assign]')?.addEventListener('click', () =>
      rootEl.querySelector('[data-adm-tab="accounts"]')?.click());
    rootEl.querySelector('[data-adm-lesson-search]')?.addEventListener('submit', event => {
      event.preventDefault();
      localUi.lessonQuery = String(new FormData(event.currentTarget).get('query') || '').trim();
      loadLessonStudents(rootEl);
    });
    rootEl.querySelector('[data-adm-lesson-student]')?.addEventListener('change', event => {
      localUi.lessonStudentId = event.target.value;
      localUi.lessonSubject = 'all';
      if (localUi.lessonStudentId) loadLessonBoard(rootEl, { clear: true });
      else {
        localUi.lessonBoard = null;
        localUi.lessonLoading = false;
        renderContent(rootEl, store.getState());
      }
    });
    rootEl.querySelector('[data-adm-lesson-subject]')?.addEventListener('change', event => {
      localUi.lessonSubject = event.target.value;
      renderContent(rootEl, store.getState());
    });
    rootEl.querySelector('[data-adm-lesson-refresh]')?.addEventListener('click', () => loadLessonBoard(rootEl));
    rootEl.querySelectorAll('[data-adm-lesson]').forEach(row => {
      const lesson = localUi.lessonBoard?.lessons?.find(entry => entry.lessonId === row.dataset.admLesson);
      if (!lesson) return;
      row.querySelector('[data-adm-lesson-operations]')?.addEventListener('click', event => openLessonOperations(rootEl, lesson, event.currentTarget));
    });
  }

  function openLessonOperations(root, lesson, opener) {
    const api = window.MingshiV2Api;
    const subjectKey = lessonSubject(lesson);
    const label = lesson.subjectLabel || subjects[subjectKey] || subjectKey;
    const plan = localUi.lessonBoard.plans?.map(entry => entry.plan || entry).find(entry => lessonSubject(entry) === subjectKey);
    const board = localUi.lessonBoard;
    const slot = board.appointments?.reservations?.find(item => item.lessonId === lesson.lessonId);
    const payload = { studentId: localUi.lessonStudentId, lessonId: lesson.lessonId, subjectKey,
      stage: lesson.stage || plan?.stage, planId: lesson.planId || plan?.planId, teacherName: slot?.signature || slot?.teacherName || '' };
    const dialog = document.createElement('dialog');
    dialog.className = 'workbench-drawer';
    dialog.dataset.wyjDrawer = '';
    dialog.setAttribute('aria-labelledby', 'adminLessonOperationTitle');
    dialog.innerHTML = `<header class="workbench-page-head"><div><h2 id="adminLessonOperationTitle">${esc(label)} · 第 ${esc(lessonNumber(lesson))} 节</h2>
      <p>${esc(lesson.date || '待安排')} · ${lessonCompleted(lesson) ? '已完成' : '待授课'}</p></div>
      <button type="button" class="v2-btn" data-wyj-drawer-close data-staff-icon="x" data-staff-tool autofocus>关闭</button></header>
      <p>${esc((lesson.topics || []).map(topic => topic.nodeTitle || topic.nodeId).join('、') || '查看本节讲义获取考点。')}</p>
      <div class="workbench-actions">
        <button type="button" class="v2-btn" data-adm-lesson-preview data-staff-icon="printer">预览 / 打印讲义</button>
        <button type="button" class="v2-btn" data-adm-lesson-word data-staff-icon="file-down">下载 2h 面授讲义</button>
        ${opener.hasAttribute('data-adm-lesson-kickoff') ? '<button type="button" class="v2-btn" data-adm-art-kickoff data-staff-icon="file-down">导出艺考首课讲义</button>' : ''}
        ${lessonCompleted(lesson) ? '<button type="button" class="v2-btn" data-adm-reverse>冲正本节课时</button>' :
        '<button type="button" disabled class="v2-btn v2-btn-primary" data-adm-lesson-complete data-staff-icon="check">确认已上课</button>'}
      </div><p class="booking-note">课次编号 ${esc(lesson.lessonId)}</p>
      <p data-usage-detail role="status">${lessonCompleted(lesson)?'本次已计入 120 分钟。':slot?'正在核对预约与消课条件…':'尚未预约，请先确认老师和时段。'}</p>
      <p role="status" data-lesson-operation-message></p>
      ${lessonCompleted(lesson) ? '' : '<section data-lesson-booking></section>'}`;
    root.append(dialog);
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    function bind(selector, action) {
      dialog.querySelector(selector)?.addEventListener('click', async event => {
        const button = event.currentTarget;
        const message = dialog.querySelector('[data-lesson-operation-message]');
        button.disabled = true;
        message.textContent = '';
        try { await action(button); }
        catch (error) { message.textContent = error.message || '面授课次操作失败。'; }
        finally { button.disabled = false; if (button.hasAttribute('data-adm-lesson-complete')) gate(); }
      });
    }
    window.MrxuReservations?.mount(dialog.querySelector('[data-lesson-booking]'), {
      board, lesson, subjectKey, subjectLabel:label,
      openAccounts:() => {
        if (!isAdmin() || localUi.lessonBoard !== board || !dialog.open) return;
        dialog.close();
        root.querySelector('[data-adm-tab="accounts"]')?.click();
      },
      isCurrent:() => isAdmin() && localUi.lessonBoard === board && localUi.lessonStudentId === payload.studentId,
      refresh:async warning => {
        window.WYJMotion.closeDrawer(dialog);
        await loadLessonBoard(root, { warning });
        void loadWorkbench(root);
      }
    });
    bind('[data-adm-lesson-preview]', async button => {
      const { handout } = await api.previewAdminLessonHandout(payload);
      if (handout && isAdmin() && dialog.open) openLessonPreview(handout, payload, button);
    });
    bind('[data-adm-lesson-word]', () => api.downloadAdminLessonDocx(payload));
    bind('[data-adm-art-kickoff]', () => window.MingshiDownloads.exportDocx({ ...payload, docType: 'art_lesson1_kickoff' }));
    const complete=dialog.querySelector('[data-adm-lesson-complete]');
    const usageText=dialog.querySelector('[data-usage-detail]');
    const usageRequest=body=>api.requestJson('/api/v1/combat/admin/lesson-reservations',{method:'POST',body:{
      ...body,studentId:payload.studentId,lessonId:payload.lessonId}});
    let usage;
    const changed=()=> slot && (dialog.querySelector('[name=startTime]')?.value!==slot.startTime ||
      dialog.querySelector('[name=teacherId]')?.value!==slot.teacherId);
    const gate=()=>{
      if (complete) complete.disabled=!usage?.eligible || changed() || !!dialog.querySelector('[data-appointment] button[type=submit]:disabled');
    };
    if (complete && slot) {
      usageRequest({action:'check-completion',version:slot.version}).then(result=>{
        if (!dialog.isConnected) return;
        usage=result.usage;
        usageText.textContent=usage?.message || '暂时无法核对，请重新打开课次。';
        gate();
      }).catch(()=>{usageText.textContent='核对失败，请重新打开课次。';});
      dialog.addEventListener('input',gate);dialog.addEventListener('change',gate);
      const booking=dialog.querySelector('[data-appointment]');
      if (booking) {
        const watcher=new MutationObserver(gate);
        watcher.observe(booking,{subtree:true,attributes:true,attributeFilter:['disabled']});
        dialog.addEventListener('close',()=>watcher.disconnect(),{once:true});
      }
    }
    bind('[data-adm-reverse]',async()=>{
      const reason=window.prompt('冲正将撤回本节 120 分钟的完成记录，保留原教学反馈和审计。请输入原因。')?.trim();
      if (!reason || !await window.MrxuDialogs.ask({title:'确认冲正本节课时？',destructive:true,accept:'确认冲正',
        detail:[board.student.displayAlias || payload.studentId,lesson.date,label,lesson.lessonId,'已上课减少 1 节',reason].join(' · ')})) return;
      await usageRequest({action:'reverse',confirmed:true,reason,completedAt:lesson.completedAt});
      window.WYJMotion.closeDrawer(dialog);
      await loadLessonBoard(root);
      void loadWorkbench(root);
    });
    bind('[data-adm-lesson-complete]', async () => {
      if (!usage?.eligible || changed() || !await window.MrxuDialogs.ask({title:'确认已上课？',accept:'确认消课',
        detail:(board.student.displayAlias || payload.studentId)+' · '+usage.message})) return;
      await api.completeAdminLesson({...payload,confirmUsage:true,bookingVersion:usage.version});
      if (!isAdmin() || payload.studentId !== localUi.lessonStudentId) return;
      window.WYJMotion.closeDrawer(dialog);
      window.MingshiV2App?.toast?.('面授完成状态已记录。', 'success');
      await loadLessonBoard(root);
      void loadWorkbench(root);
    });
    window.WYJMotion.openDrawer(dialog, opener);
  }

  function printDispatchHandoutHtml(dispatch) {
    if (!dispatch) return;
    const formatOptions = question => (question.options || []).map(option => {
      const text = typeof option === 'string' ? option : [option.label, option.text || option.content].filter(Boolean).join('. ');
      return `<div style="margin:2px 0;">${esc(text)}</div>`;
    }).join('');
    const unitsHtml = (dispatch.units || []).map((u, idx) => `
      <div style="page-break-inside:avoid;margin-bottom:20px;border-bottom:2px solid #CBD5E1;padding-bottom:14px;">
        <h2 style="margin:0 0 8px;font-size:17px;color:#1D4ED8;">考点 ${idx + 1}：${esc(u.chapterTitle ? `${u.chapterTitle} · ` : '')}${esc(u.nodeTitle)}</h2>
        <div style="background:#FEF2F2;padding:8px 10px;border-radius:6px;margin-bottom:10px;font-size:13px;">
          <strong>涉及学员：</strong>${esc((u.stuckStudents || []).map(s => `${s.studentName}${s.wrongQIds?.length ? `(错题:${s.wrongQIds.join(',')})` : ''}`).join('；') || '全班共性强化')}
        </div>
        <div style="background:#EFF6FF;padding:8px 10px;border-radius:6px;margin-bottom:10px;font-size:13px;">
          <strong>零基础公式推导与概念卡：</strong>
          ${(u.conceptCard?.blocks || []).map(block => `
            <div><strong>${esc(block.label)}</strong></div>
            ${(block.lines || []).map(line => `<div>${esc(line)}</div>`).join('')}
          `).join('')}
        </div>
        <div>
          <strong>核心母题与九维解析：</strong>
          ${(u.motherQuestions || []).map((q, qi) => `
            <div style="margin:8px 0;padding:8px;border:1px solid #E2E8F0;border-radius:6px;">
              <div><strong>母题 ${qi + 1}：</strong>${esc(q.stem)}</div>
              ${formatOptions(q)}
              <div style="color:#166534;margin-top:4px;"><strong>参考答案：</strong>${esc(q.answer)}</div>
              ${(q.deepStudy?.sections || []).map(s => `<div style="font-size:12.5px;color:#334155;margin-top:3px;"><strong>[${esc(s.heading)}]</strong> ${esc(s.body)}</div>`).join('')}
            </div>
          `).join('')}
        </div>
        <div>
          <strong>课后变灯验收题（2道同源变式）：</strong>
          ${(u.acceptanceQuestions || []).map((q, ai) => `
            <div style="margin:6px 0;padding:8px;border:1px dashed #94A3B8;border-radius:6px;">
              <div><strong>验收题 ${ai + 1}：</strong>${esc(q.stem)}</div>
              ${formatOptions(q)}
              <div style="height:42px;"></div>
            </div>
          `).join('')}
        </div>
      </div>
    `).join('');

    window.MingshiV2Api.printHtmlDocument({
      title: dispatch.title || '《面授攻坚讲义》',
      subtitle: `授课科目：${dispatch.subjectLabel} ｜ 授课老师：${dispatch.teacherName || '授课老师'} ｜ 生成日期：${dispatch.generatedAt || ''}`,
      htmlBody: unitsHtml
    });
  }

  const workQueues = [
    ['placement', '待建档定级新学员', '办理建档', 'user-round', 'gray'],
    ['lessons', '今日待派单 / 确认课次', '办理排课', 'calendar-days', 'gray'],
    ['redLag', '红灯滞后需预警学员', '查看预警', 'activity', 'red'],
    ['unsigned', '本周待催签家校周报', '跟进签收', 'file-pen-line', 'yellow']
  ];

  const adminTabs = [
    ['today', '今日待办', 'layout-dashboard'], ['summary', '总体汇总结果', 'chart-column'], ['direct', '极速建档授权', 'zap'],
    ['dispatch', '按科聚合派单', 'list-checks'], ['lessons', '教务总控与排课台', 'calendar-days'],
    ['accounts', '学员与账号管理', 'users'], ['users', '学员档案', 'user-round'],
    ['codes', '会员等级与激活码管理', 'ticket'], ['inventory', '题库与讲义资产中心', 'library-big'],
    ['referrals', '招生渠道', 'chart-column'], ['settings','设置','activity']
  ];

  const promotionSites = [['junior', '初中诊断'], ['senior', '高中诊断'], ['art', '艺考诊断']];
  const funnelSiteLabel = { main: 'mrxu.uk', junior: 'junior.mrxu.uk', senior: 'senior.mrxu.uk', art: 'art.mrxu.uk' };

  const panelKey=()=> 'mrxu.admin.panel.'+adminOwner();
  function rememberPanel(){
    if(!isAdmin()||localUi.workbenchOwner!==adminOwner())return;
    const {activeTab,assetTab,usersQuery,lessonQuery,lessonSubject,lessonStudentId,subjectFilter,categoryFilter,enrollmentDays}=localUi;
    try{sessionStorage.setItem(panelKey(),JSON.stringify({activeTab,assetTab,usersQuery,lessonQuery,lessonSubject,
      lessonStudentId,subjectFilter,categoryFilter,enrollmentDays}));}catch{}
  }
  function restorePanel(){
    localUi.lessonSubject=localUi.subjectFilter=localUi.categoryFilter='all';
    localUi.enrollmentDays='7';
    if(window.performance?.getEntriesByType?.('navigation')?.[0]?.type!=='reload')return;
    let saved;
    try{saved=JSON.parse(sessionStorage.getItem(panelKey()));}catch{}
    if(!saved||typeof saved!=='object')return;
    if(adminTabs.some(([id])=>id===saved.activeTab))localUi.activeTab=saved.activeTab;
    if(['manual','jinkaojuan','summary'].includes(saved.assetTab))localUi.assetTab=saved.assetTab;
    for(const k of ['lessonSubject','subjectFilter'])if(Object.hasOwn(subjects,saved[k]))localUi[k]=saved[k];
    if(Object.hasOwn(scenes,saved.categoryFilter))localUi.categoryFilter=saved.categoryFilter;
    if(saved.enrollmentDays==='30')localUi.enrollmentDays='30';
    for(const k of ['usersQuery','lessonQuery','lessonStudentId']){
      if(typeof saved[k]==='string'&&saved[k].length<=128)localUi[k]=saved[k];
    }
  }
  function maintenanceMarkup(){
    return `<section class="staff-settings" aria-labelledby="admin-settings-title">
      <h2 id="admin-settings-title">设置与运维</h2>
      <p>查看系统状态或核对备份。只有点击一键探测才会运行健康检查。</p>
    <div class="staff-operations-side"><section class="workbench-card" aria-labelledby="adminHealthTitle">
      <div class="staff-section-head"><h2 id="adminHealthTitle">系统健康</h2>
      <button class="v2-btn v2-btn-primary" type="button" data-system-health-run data-staff-icon="activity" data-staff-tool>一键探测</button></div>
      <p role="status" data-system-health-summary></p>
      <ul data-system-health-results></ul>
    </section>
    <div data-admin-r2-backups></div></div>
    </section>`;
  }

  function promotionMarkup() {
    return `<div class="staff-operations"><section class="workbench-card" aria-labelledby="adminFunnelTitle">
      <div class="staff-section-head"><h2 id="adminFunnelTitle">招生转化</h2>
      <label class="scene-actions">统计区间
        <select class="v2-input" data-enrollment-window><option value="7">近 7 天</option><option value="30">近 30 天</option></select>
      </label></div>
      <details class="staff-definitions"><summary>统计口径</summary><p>按首次诊断触达归因。绑定、注册或认领只算身份关联。有效诊断按有作答的完整五题报告、含识别结果的真实拍卷计份。联系和报价按登记对象去重。实收按已核实的收款凭据登记，续费单列。首次正式开通按权益生效人次，首课按首次完成课次。人工授权和赠课单列，不作为收款依据。</p></details>
      <div role="status" data-enrollment-summary>${skeleton('正在读取转化数据')}</div>
      <div data-business-stages></div>
      <details class="staff-definitions" data-enrollment-journal><summary>登记联系、报价、实收、续费或赠课</summary>
        <form class="account-form">
          <label>搜索姓名或编号尾号<input class="v2-input" name="filter" type="search" autocomplete="off"></label>
          <label>线索或学员<select class="v2-select" name="key" required></select></label>
          <label>进展<select name="action" class="v2-select"><option value="contact">已联系</option><option value="quote">已报价</option>
            <option value="paid">实收（不含续费）</option><option value="renewal">续费收款</option><option value="gift">赠课</option></select></label>
          <label hidden>金额（元）<input type="number" class="v2-input" min="0.01" step="0.01" name="amount"></label>
          <label hidden>赠送课时<input type="number" class="v2-input" min="1" max="1000" step="1" name="hours"></label>
          <label hidden>收款回单编号<input class="v2-input" maxlength="80" name="receipt" placeholder="请勿填银行卡号或密码"></label>
          <label hidden><input type="checkbox" name="confirmed"> 已核对回单，确认到账，未重复登记</label>
          <label>备注（选填）<input class="v2-input" name="note" maxlength="140"></label>
          <button type="submit" class="v2-btn v2-btn-primary">保存进展</button>
          <p>仅登记实际进展，不改变账号权益，也不会向家长发消息。</p>
          <p role="status"></p>
        </form><div data-enrollment-history></div>
      </details>
      <div class="workbench-table-wrap" data-enrollment-table></div>
    </section>
    <section class="workbench-card workbench-promotion" aria-labelledby="adminPromotionTitle">
      <h2 id="adminPromotionTitle">招生站二维码</h2>
      <div class="workbench-grid workbench-grid-three">
        ${promotionSites.map(([site, label]) => {
          const hostname = funnelSiteLabel[site];
          const file = `/public/assets/enrollment-qrs/${site}.png`;
          return `<article class="workbench-promotion-card"><h3>${label}</h3>
            <img src="${file}" width="1320" height="1320" loading="lazy" alt="${label}网站二维码">
            <a href="https://${hostname}" target="_blank" rel="noopener">${hostname}</a>
            <a class="v2-btn" href="${file}" download="${hostname}.png" data-staff-icon="download" data-staff-tool>下载高清 PNG</a></article>`;
        }).join('')}
      </div>
      <details class="workbench-promotion-card">
        <summary>极速摸底预约（最近 50 条）</summary>
        <div data-quick-booking-list>展开后读取预约。</div>
      </details></section></div>`;
  }

  const operationLabels={diagnostic:'有效诊断',contact:'已联系',quote:'已报价',paid:'实收',opened:'正式开通',firstLesson:'首课完成',renewal:'续费',gift:'赠课',manual:'人工授权'};
  const yuan=cents=>'¥'+(cents/100).toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2});
  function stageMarkup(stats) {
    if(!stats)return '<p>本期尚未生成经营分项。</p>';
    return `<dl class="business-stages">${Object.entries(operationLabels).map(([key,label])=>{
      const row=stats[key]||{};
      const value=key==='diagnostic'?row.records+' 份':key==='gift'?row.hours+' 课时':
        ['renewal','paid','quote'].includes(key)?yuan(row.cents):row.people+' 人';
      return `<div><dt>${label}</dt><dd>${esc(value)}</dd>
        ${['gift','renewal','paid','quote'].includes(key)?`<dd class="stage-count"><small>${Number(row.people)} 人 · ${Number(row.records)} 笔</small></dd>`:''}</div>`;
    }).join('')}</dl>`;
  }

  function bindJournal(root,refresh) {
    const host=root.querySelector('[data-enrollment-journal]');
    if(!host||host.dataset.ready)return;
    host.dataset.ready='1';
    const form=host.querySelector('form'),fields=form.elements,submit=form.querySelector('button'),status=form.querySelector('[role=status]');
    const list=host.querySelector('[data-enrollment-history]');
    const url='/api/admin/enrollment-ledger';
    const call=window.MingshiV2Api.requestJson;
    let seq=0,id=crypto.randomUUID(),timer;
    function update() {
      const action=fields.action.value;
      const money=['paid','renewal'].includes(action);
      for(const [key,on] of Object.entries({amount:money||action==='quote',receipt:money,hours:action==='gift',confirmed:money})){
        fields[key].disabled=!on;fields[key].required=on;fields[key].parentNode.hidden=!on;
      }
      fields.confirmed.checked=false;
    }
    async function load(key=''){
      const version=++seq;
      list.textContent='正在读取…';
      try{
        const {people,history}=await call(url+'?'+new URLSearchParams({query:fields.filter.value,key}));
        if(seq!==version||!host.isConnected)return;
        if(!key)fields.key.replaceChildren(new Option('选择一条记录',''),...people.map(p=>new Option(p.name+' · '+p.type+' · 尾号 '+p.suffix,p.key)));
        list.innerHTML=key?`<ol>${history.map(h=>`<li>${esc(h.at.slice(0,10))} · ${esc(operationLabels[h.action])}
          ${h.amountCents?yuan(h.amountCents):h.giftHours?Number(h.giftHours)+' 课时':''} · ${esc(h.operator||'教务')}
          ${h.receiptSuffix?' · 回单尾号 '+esc(h.receiptSuffix):''}　${esc(h.note)}</li>`).join('')}</ol>`:'';
      }catch{ if(seq===version)list.textContent='记录暂不可用，重新输入姓名可重试。'; }
    }
    host.ontoggle=()=>{if(host.open&&!fields.key.options.length)void load();};
    fields.filter.oninput=()=>{clearTimeout(timer);fields.key.replaceChildren();++seq;timer=setTimeout(()=>load(),200);};
    fields.key.onchange=()=>{fields.confirmed.checked=false;void load(fields.key.value);};
    fields.action.onchange=update;
    form.oninput=()=>{id=crypto.randomUUID();status.textContent='';};
    form.onsubmit=async e=>{
      e.preventDefault();
      if(submit.disabled||!form.reportValidity())return;
      const values=Object.fromEntries(new FormData(form));
      const body={key:values.key,action:values.action,amountCents:Math.round(Number(values.amount||0)*100),giftHours:Number(values.hours||0),
        receiptRef:values.receipt||'',note:values.note,confirmed:!!values.confirmed,id};
      submit.disabled=true;
      try{
        await call(url,{method:'POST',body});
        id=crypto.randomUUID();
        status.textContent='已登记，账号权益保持原状。';
        for(const k of ['note','amount','receipt','hours'])fields[k].value='';
        fields.confirmed.checked=false;
        await load(fields.key.value);await refresh();
      }catch(err){status.textContent=[409,404,422].includes(err.status)?err.message:'登记未确认，请保持内容不变并重试。';}
      finally{submit.disabled=false;}
    };
    update();
  }

  function funnelRow(row, label, tag = '全部') {
    const rate = value => Number.isFinite(value) ? value.toLocaleString('zh-CN') + '%' : '—';
    return `<tr><th scope="row">${esc(label)}</th><td>${esc(tag)}</td>
      <td>${Number(row.diagnosedCount)}（拍卷 ${Number(row.photoCount)}，摸底 ${Number(row.quickCount)}）</td>
      <td>${Number(row.leadCount)}</td><td>${Number(row.openedCount)}</td>
      <td>${rate(row.touchToLead)}</td><td>${rate(row.leadToOpened)}</td><td>${rate(row.touchToOpened)}</td></tr>`;
  }

  async function loadEnrollmentFunnel(root) {
    const feedback = root.querySelector('[data-enrollment-summary]');
    if (!feedback) return;
    const select = root.querySelector('[data-enrollment-window]');
    select.value=localUi.enrollmentDays||'7';
    select.onchange=()=>{localUi.enrollmentDays=select.value;rememberPanel();};
    const table = root.querySelector('[data-enrollment-table]');
    try {
      let { windows } = await window.MingshiV2Api.requestJson('/api/admin/enrollment-funnel');
      const renderWindow = () => {
        const windowStats = windows?.find(period => period.days === Number(select.value));
        if (!windowStats) {
          feedback.textContent = '转化数据暂不可用。';
          return;
        }
        feedback.textContent = '';
        root.querySelector('[data-business-stages]').innerHTML=stageMarkup(windowStats.operations);
        table.innerHTML = `<table class="workbench-table" aria-label="近 ${windowStats.days} 天招生转化">
          <thead><tr><th>站点</th><th>销售归因标签</th><th>诊断触达</th><th>身份关联</th><th>关联后开通</th>
          <th>触达 → 关联</th><th>关联 → 开通</th><th>触达 → 开通</th></tr></thead><tbody>
          ${funnelRow(windowStats.totals, '全站')}
          ${windowStats.sites.map(site => funnelRow(site, funnelSiteLabel[site.site]) +
            site.tags.map(tag => funnelRow(tag, funnelSiteLabel[site.site], tag.tag || '未标记')).join('')).join('')}
          </tbody></table>`;
      };
      bindJournal(root,async()=>{
        try{({windows}=await window.MingshiV2Api.requestJson('/api/admin/enrollment-funnel'));renderWindow();}
        catch{feedback.textContent='登记已保存，统计暂未更新，请刷新。';}
      });
      select.addEventListener('change', renderWindow);
      renderWindow();
    } catch {
      feedback.textContent = '转化数据暂不可用。';
    }
  }

  function bindSystemHealth(root) {
    const button = root.querySelector('[data-system-health-run]');
    const feedback = root.querySelector('[data-system-health-summary]');
    const list = root.querySelector('[data-system-health-results]');
    const labels = { d1Read: 'D1 读取', d1Write: 'D1 写入', r2: 'R2 存储',
      primaryModel: '主多模态模型', backupModel: '备多模态模型' };
    const stateLabels = { green: '正常', yellow: '待确认', red: '异常' };
    const reasons = { not_configured: '未配置', timeout: '响应超时', rate_limited: '服务限流',
      access_denied: '授权失败', unavailable: '服务不可用' };
    button.addEventListener('click', async () => {
      button.disabled = true;
      feedback.textContent = '正在探测…';
      list.replaceChildren();
      try {
        const { status, checks } = await window.MingshiV2Api.requestJson('/api/admin/system-health', { method: 'POST' });
        list.innerHTML = checks.map(check => {
          const state = Object.hasOwn(stateLabels, check.status) ? check.status : 'red';
          const detail = reasons[check.code] || (Number.isFinite(check.latencyMs) ? check.latencyMs + ' 毫秒' : '');
          return `<li><span class="v2-badge ${state}">${stateLabels[state]}</span> ${esc(labels[check.key])} ${esc(detail)}</li>`;
        }).join('');
        feedback.textContent = '系统状态 · ' + (stateLabels[status] || '异常');
      } catch {
        feedback.textContent = '探测请求失败，请稍后重试。';
      } finally {
        button.disabled = false;
      }
    });
  }

  function bindAdminOperations(root) {
    const bookingList = root.querySelector('[data-quick-booking-list]');
    bookingList?.closest('details').addEventListener('toggle', async event => {
      if (!event.currentTarget.open) return;
      bookingList.textContent = '正在读取预约…';
      try {
        const { bookings } = await window.MingshiV2Api.requestJson('/api/admin/enrollment/quick-bookings');
        if (!bookings?.length) {
          bookingList.textContent = '暂无预约。';
          return;
        }
        const list = document.createElement('ul');
        list.append(...bookings.map(booking => {
          const item = document.createElement('li');
          const at = new Date(booking.bookedAt.replace(' ', 'T') + 'Z');
          const date = new Intl.DateTimeFormat('zh-CN', {
            timeZone: 'Asia/Shanghai', dateStyle: 'short', timeStyle: 'short'
          }).format(at);
          const phone = document.createElement('a');
          phone.href = 'tel:' + booking.phone;
          phone.textContent = booking.phone;
          item.append(document.createTextNode(date + ' · ' + booking.subject + ' · ' + booking.name + ' · '), phone,
            document.createTextNode(' · 预计 ' + booking.estimatedLessons + ' 次 2h 面授课'));
          const open=document.createElement('button');
          open.type='button';open.className='v2-btn v2-btn-sm';open.dataset.intakeSource='quick:'+booking.id;
          open.textContent='查重并建档';item.append(open);
          return item;
        }));
        bookingList.replaceChildren(list);
      } catch (error) { bookingList.textContent = error.message || '预约暂时无法读取。'; }
    });
    void loadEnrollmentFunnel(root);
  }

  function bindMaintenance(root){
    bindSystemHealth(root);
    const backupHost = root.querySelector('[data-admin-r2-backups]');
    void import('/frontend/components/admin-r2-backups.js').then(({ createR2BackupCard }) => {
      if (backupHost.isConnected) backupHost.append(createR2BackupCard());
    }).catch(() => { backupHost.textContent = '备份列表暂不可用。'; });
  }

  async function loadWorkbench(root) {
    if (localUi.workbenchLoading || !isAdmin()) return;
    localUi.workbenchLoading = true;
    localUi.workbenchError = '';
    const owner = adminOwner();
    const button = root.querySelector('[data-admin-reload]');
    if (button) button.disabled = true;
    try {
      const data = await window.MingshiV2Api.requestJson('/api/v1/combat/admin/workbench');
      if (isAdmin() && adminOwner() === owner) localUi.workbench = data;
    } catch (error) {
      if (isAdmin() && adminOwner() === owner) localUi.workbenchError = error.message || '今日待办暂时无法读取。';
    }
    finally {
      if (isAdmin() && adminOwner() === owner) {
        localUi.workbenchLoading = false;
        if (root.isConnected && root.dataset.activeModule === 'admin') {
          if (localUi.activeTab === 'today' || (localUi.activeTab === 'inventory' && localUi.assetTab === 'summary')) renderContent(root, window.MingshiV2Store.getState());
          else {
            const currentButton = root.querySelector('[data-admin-reload]');
            if (currentButton) currentButton.disabled = false;
          }
        }
      }
    }
  }

  function workbenchMarkup() {
    const board = localUi.workbench;
    return `<section class="workbench-card staff-summary" aria-labelledby="adminTodayTitle">
      <div class="staff-section-head"><div><h2 id="adminTodayTitle">今日待办</h2>
        ${board?.today ? `<time datetime="${esc(board.today)}">${esc(board.today)}</time>` : ''}</div>
        <div class="staff-tools" role="group" aria-label="班级督导操作">
          <button type="button" class="v2-btn v2-btn-sm" data-admin-art-teaching data-staff-icon="graduation-cap">本周教学同步督导台</button>
          <button type="button" class="v2-btn v2-btn-sm" data-admin-art-mock="assignments" data-staff-icon="clipboard-list">本周阶段模考、打印与录分</button>
        </div>
      </div>
      ${localUi.workbenchError ? `<p role="alert">${esc(localUi.workbenchError)}</p>` : ''}
      <div class="workbench-table-wrap"><table class="workbench-table" aria-labelledby="adminTodayTitle">
        <thead><tr><th scope="col">事项</th><th scope="col">待办</th><th scope="col">操作</th></tr></thead>
        <tbody>${workQueues.map(([key, title, label, icon, tone]) => {
          const count = board?.[key]?.length;
          const value = count ?? '—';
          const owner={placement:'建档教务',lessons:'排课教务与任课教师',redLag:'任课教师',unsigned:'家校跟进教务'}[key];
          return `<tr><th scope="row">${title}<small class="queue-owner">${owner}</small></th><td><span class="v2-badge ${count > 0 ? tone : 'gray'}${count == null && !localUi.workbenchError ? ' staff-placeholder' : ''}" ${count == null && !localUi.workbenchError ? 'role="status" aria-label="正在读取"' : ''}>${value}</span></td>
            <td><button type="button" class="v2-btn v2-btn-sm" data-admin-queue="${key}" data-staff-icon="${icon}">${label}</button></td></tr>`;
        }).join('')}</tbody>
      </table></div>
    </section>`;
  }

  function inventoryMarkup() {
    const board = localUi.workbench;
    if (!board) return `<section class="workbench-card"><h2>题库与知识库数据概览</h2>${localUi.workbenchError ? `<p role="alert">${esc(localUi.workbenchError)}</p>` : skeleton('正在读取统计')}</section>`;
    const counts = rows => new Map((rows || []).map(row => [`${row.stage}/${row.subjectKey}`, Number(row.count)]));
    const questions = counts(board.questions);
    const cards = counts(board.cards);
    return `<section class="workbench-card"><h2>题库与知识库数据概览</h2><div class="workbench-table-wrap">
      <table class="workbench-table"><thead><tr><th>学段</th><th>学科</th><th>可用题目</th><th>知识卡</th><th>直达</th></tr></thead><tbody>
      ${[['senior', '高中', Object.keys(subjects)], ['junior', '初中', ['cn','math','en','phys','chem']]].flatMap(([stage, name, keys]) =>
        keys.map(key => `<tr><td>${name}</td><th scope="row">${esc(subjects[key])}</th><td>${questions.get(`${stage}/${key}`) || 0}</td>
          <td>${cards.get(`${stage}/${key}`) || 0}</td><td><a href="/qbank?stage=${stage}&amp;subject=${key}">题库</a> ·
          <a href="/knowledge?stage=${stage}&amp;subject=${key}">知识卡</a></td></tr>`)).join('')}
      </tbody></table></div></section>`;
  }

  function followUpControls(row,i) {
    if (!row.reportVersion) return '';
    const follow=row.follow||{};
    const date=value=>new Date(value).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false});
    return `<div class="follow-actions" data-follow="${i}"><small>${esc(row.periodStart)} 至 ${esc(row.periodEnd)} · 版本 ${esc(row.reportVersion.slice(0,9))}</small>
      <p role="status">${follow.corrected?'已更正 · ':''}${esc(follow.label||'待催签')}${follow.operator?' · '+esc(follow.operator)+' · '+esc(date(follow.at)):''}
      ${follow.nextContact?' · 下次 '+esc(date(follow.nextContact)):''}</p>
      <label>下次跟进（北京时间）<input class="v2-input" type="datetime-local" data-next-contact></label>
      <button type="button" class="v2-btn v2-btn-sm" data-touch="contacted">登记已联系</button>
      <button type="button" class="v2-btn v2-btn-sm" data-touch="replied">登记已回复</button></div>`;
  }
  async function markFollow(root,dialog,row,index,action) {
    const holder=dialog.querySelector('[data-follow="'+index+'"]');
    if(!holder||!row.reportVersion)return;
    const status=holder.querySelector('[role=status]');
    const time=holder.querySelector('[data-next-contact]').value;
    const {periodStart,reportVersion,studentId,parentId}=row;
    const buttons=holder.closest('tr').querySelectorAll('button');
    buttons.forEach(b=>b.disabled=true);
    try{
      const saved=await window.MingshiV2Api.requestJson('/api/admin/family-followup',{method:'POST',body:{
        id:crypto.randomUUID(),studentId,parentId,action,periodStart,reportVersion,
        nextContact:time?time+':00+08:00':null}});
      const levels=['pending','copied','contacted','replied'];
      if(levels.indexOf(row.follow?.action)<=levels.indexOf(action))row.follow=saved;
      const follow=row.follow||saved;
      status.textContent=follow.label+' · '+follow.operator+(follow.nextContact?' · 下次 '+new Date(follow.nextContact).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'}):'');
    }catch(error){
      status.textContent=error.status===409?'周报已更新或已签收，重新打开待办查看。':error.status===422?'请检查下次跟进时间。':'跟进记录未保存，请重试。';
      if(error.status===409)dialog.addEventListener('close',()=>loadWorkbench(root),{once:true});
    }finally{buttons.forEach(b=>b.disabled=false);}
  }

  function bindIntake(root) {
    if(root.dataset.intakeBound)return;
    root.dataset.intakeBound='1';
    root.addEventListener('click',event=>{
      const source=event.target.closest('[data-intake-source]');
      if(source&&isAdmin()){
        localUi.sourceKey=source.dataset.intakeSource;
        root.querySelector('[data-adm-tab="direct"]')?.click();
      }
      const next=event.target.closest('[data-official-placement]');
      if(next&&isAdmin()){
        localUi.placementTarget={studentId:next.dataset.officialPlacement,subjectKey:next.dataset.subject};
        root.querySelector('[data-adm-tab="accounts"]')?.click();
      }
    });
    root.addEventListener('admin:existing',event=>{
      if(!event.detail?.studentId||!isAdmin())return;
      localUi.sourceKey='';
      localUi.usersQuery=event.detail.studentId;
      root.querySelector('[data-adm-tab="users"]')?.click();
    });
  }

  function openQueue(root, key, opener) {
    const queue = workQueues.find(([name]) => name === key);
    if (!queue) return;
    const rows = localUi.workbench?.[key];
    const dialog = document.createElement('dialog');
    dialog.className = 'workbench-drawer';
    dialog.dataset.wyjDrawer = '';
    dialog.setAttribute('aria-label', queue[1]);
    dialog.innerHTML = `<header class="workbench-page-head"><h2>${queue[1]}</h2><button type="button" class="v2-btn" data-wyj-drawer-close data-staff-icon="x" data-staff-tool autofocus>关闭</button></header>
      ${rows?.length ? `<div class="workbench-table-wrap"><table class="workbench-table"><thead><tr><th>学员</th><th>处理事项</th><th>操作</th></tr></thead><tbody>
      ${rows.map((row,i) => `<tr><th scope="row">${esc(row.studentAlias || row.studentId)}
          <small class="queue-owner">跟进 · ${esc(row.follow?.operator||row.teacherName||row.staffNames||'教务待分配')}</small></th>
        <td>${esc(key === 'lessons' ? `${subjects[row.subjectKey] || row.subjectKey} 第 ${row.lessonNumber} 节 · ${row.teacherName || '待派单'}`
          : key === 'unsigned' ? row.parentName : key === 'redLag' ? '红灯滞后' : '尚未保存分科学习计划')}${key==='unsigned'?followUpControls(row,i):''}</td>
        <td><button type="button" class="v2-btn v2-btn-sm" data-admin-row="${esc(row.studentId)}" data-admin-lesson="${esc(row.lessonId || '')}" data-staff-icon="${key === 'unsigned' ? 'copy' : 'folder-open'}"${key === 'unsigned' ? ' aria-live="polite"' : ' data-staff-tool'}>${key === 'unsigned' ? row.follow?.action==='copied'?'已复制 · 再次复制':'复制催签提醒' : '打开处理'}</button></td></tr>`).join('')}
      </tbody></table></div>` : `<p>${rows ? '当前没有待办。' : esc(localUi.workbenchError || '正在读取待办。')}</p>`}
      <div class="staff-tools"><button type="button" class="v2-btn" data-admin-manage data-staff-icon="arrow-right">${key === 'placement' || key === 'unsigned' ? '打开账号管理' : '打开排课与派单'}</button>
      ${key === 'placement' ? '<button type="button" class="v2-btn v2-btn-primary" data-admin-add-student data-staff-icon="plus">+ 新增学员</button>' : ''}</div>
      ${key === 'placement' ? '<div data-admin-placement-editor></div>' : ''}`;
    const placementPanel = dialog.querySelector('[data-admin-placement-editor]');
    const adminAccounts = window.MingshiV2Modules.ModuleAdminAccounts;
    let createdStudent = false;
    (placementPanel ? document.body : root).append(dialog);
    dialog.addEventListener('close', () => {
      dialog.remove();
      if (createdStudent && root.isConnected) void loadWorkbench(root);
    }, { once: true });
    function showPlacement(student, parentUsername, studentPassword) {
      placementPanel.innerHTML = `<div data-admin-placement-receipt></div><div data-admin-placement-membership></div><button type="button" class="v2-btn" data-admin-open-profile>打开学员档案</button>`;
      if (studentPassword) family()?.renderReceipt(placementPanel.querySelector('[data-admin-placement-receipt]'), student, studentPassword);
      void adminAccounts.renderStudentMembership(placementPanel.querySelector('[data-admin-placement-membership]'), student,
        parentUsername ? `学员账号已创建并绑定家长账号 ${parentUsername}。` : '');
      placementPanel.querySelector('[data-admin-open-profile]').onclick = () => {
        window.WYJMotion.closeDrawer(dialog);
        localUi.activeTab = 'users';
        localUi.usersQuery = student.studentId;
        void loadUsers(root);
      };
    }
    dialog.querySelector('[data-admin-add-student]')?.addEventListener('click', () => {
      adminAccounts.renderEnrollment(placementPanel, (student, parentUsername, studentPassword) => {
        createdStudent = true;
        showPlacement(student, parentUsername, studentPassword);
      });
      placementPanel.querySelector('input')?.focus();
    });
    dialog.querySelector('[data-admin-manage]').onclick = () => {
      window.WYJMotion.closeDrawer(dialog);
      root.querySelector(`[data-adm-tab="${key === 'placement' || key === 'unsigned' ? 'accounts' : 'lessons'}"]`)?.click();
    };
    if (key==='unsigned') {
      dialog.querySelectorAll('[data-touch]').forEach(btn=>{
        const index=Number(btn.closest('[data-follow]').dataset.follow);
        btn.onclick=()=>markFollow(root,dialog,rows[index],index,btn.dataset.touch);
      });
      const signed=localUi.workbench?.signed||[];
      if(signed.length)dialog.insertAdjacentHTML('beforeend',`<details><summary>已签收 · ${signed.length}</summary>
        <ul>${signed.map(row=>`<li>${esc(row.studentAlias)} · ${esc(row.parentName)} · ${esc(row.periodStart)} · 已签收
          ${esc(String(row.follow.at).slice(0,10))}</li>`).join('')}</ul></details>`);
    }
    dialog.querySelectorAll('[data-admin-row]').forEach((button, index) => button.addEventListener('click', async () => {
      if (key === 'unsigned') {
        const row = rows[index];
        try {
          const link = new URL('https://mrxu.uk/parent?sign=weekly');
          link.searchParams.set('studentId', row.studentId);
          if (row.periodStart)link.searchParams.set('periodStart',row.periodStart);
          if (row.reportVersion)link.searchParams.set('reportVersion',row.reportVersion);
          await navigator.clipboard.writeText(`${row.parentName || '家长'}您好，请登录考点消灯家长端，核对孩子姓名并确认本周学情周报。${link.href}`);
          button.textContent = '已复制';
          await markFollow(root,dialog,row,index,'copied');
        } catch (_) { button.textContent = '复制失败，请重试'; }
        return;
      }
      if (key === 'placement') {
        const student = rows.find(item => item.studentId === button.dataset.adminRow);
        if (student) showPlacement({ ...student, displayName: student.studentAlias });
        return;
      }
      window.WYJMotion.closeDrawer(dialog);
      localUi.activeTab = 'lessons';
      localUi.lessonSubject = 'all';
      localUi.lessonStudentId = button.dataset.adminRow;
      localUi.lessonBoard = null;
      await loadLessonBoard(root);
      const slot = button.dataset.adminLesson;
      if (slot && localUi.activeTab === 'lessons' && localUi.lessonStudentId === button.dataset.adminRow) {
        root.querySelector(`[data-adm-lesson="${CSS.escape(slot)}"] [data-adm-lesson-operations]`)?.click();
      }
    }));
    window.WYJMotion.openDrawer(dialog, opener);
  }

  function renderContent(rootEl, state) {
    const store = window.MingshiV2Store;

    if (!isAdmin()) {
      manualEditor = null;
      insertAnchor = null;
      disposeJingjiang();
      rootEl.innerHTML = `
        <div class="v2-module-guide">
          <div>
            <h2 class="v2-guide-title">老师派单与教务总控台</h2>
            <p class="v2-guide-one-liner">按科聚合红灯派单台 · 会员激活码管理台</p>
          </div>
          <button type="button" class="v2-btn v2-btn-sm" id="admBackLightsBtn">返回 ① 考点消灯盘</button>
        </div>
        <section class="v2-card" style="text-align:center;padding:40px 20px;">
          <h3 style="margin:0 0 10px;font-size:19px;">需要使用管理员密码登录</h3>
          <p style="margin:0 0 18px;color:var(--text-sub);font-size:14.5px;">
            请使用管理员账号查看老师派单、学员与激活码管理功能。
          </p>
          <button type="button" class="v2-btn v2-btn-primary" id="admOpenLoginBtn">立即输入管理员密码登录 →</button>
        </section>
      `;
      rootEl.querySelector('#admBackLightsBtn')?.addEventListener('click', () => store.setActiveModule('lights'));
      rootEl.querySelector('#admOpenLoginBtn')?.addEventListener('click', () => window.MingshiV2App.openLogin());
      return;
    }
    if (jingjiangRoute() && !window.MingshiV2Api.getSessionAuth()?.trial) { mountJingjiang(rootEl); return; }
    disposeJingjiang();
    if (localUi.activeTab === 'inventory' && localUi.assetTab === 'manual' && manualEditor && rootEl.contains(manualEditor)) return;
    if (localUi.activeTab === 'direct' && rootEl.querySelector('[data-adm-direct-host]')) return;
    if (localUi.activeTab === 'referrals' && rootEl.querySelector('[data-adm-referral-host]')) return;
    if (localUi.activeTab === 'summary' && rootEl.querySelector('[data-admin-summary]')?.dataset.owner === adminOwner() && adminOwner()) return;
    rememberPanel();
    const focusedTab = document.activeElement?.closest?.('[data-adm-tab]');
    const restoreTab = focusedTab && rootEl.contains(focusedTab) ? focusedTab.dataset.admTab : '';
    window.MingshiEnrolledSubjects?.bind(rootEl);

    const subjTabs = Object.entries({ all: '全科汇总', ...subjects });

    let tabHtml = '';
    if (localUi.activeTab === 'direct') {
      tabHtml = '<div data-adm-direct-host></div>';
    } else if (localUi.activeTab === 'referrals') {
      tabHtml = '<div data-adm-referral-host></div>';
    } else if (localUi.activeTab === 'today') {
      tabHtml = promotionMarkup();
    } else if (localUi.activeTab === 'summary') {
      tabHtml = '<section data-admin-summary aria-label="总体汇总结果"></section>';
    } else if (localUi.activeTab==='settings') {
      tabHtml=maintenanceMarkup();
    } else if (localUi.activeTab === 'inventory') {
      tabHtml = `<div class="v2-seg-group" role="group" aria-label="题库与讲义资产中心">
        ${[['summary', '题库与知识库概览'], ['jinkaojuan', '金考卷5年真题库'], ['manual', '手动录入题目']].map(([key, label]) =>
          `<button type="button" class="v2-seg-btn${localUi.assetTab === key ? ' active' : ''}"
            data-admin-asset-tab="${key}" aria-pressed="${localUi.assetTab === key}">${label}</button>`).join('')}
        </div>${localUi.assetTab === 'manual' ? '<div data-admin-manual-question></div>' :
          localUi.assetTab === 'jinkaojuan' ? '<div data-admin-art-mock-assets></div>' : inventoryMarkup()}`;
    } else if (localUi.activeTab === 'accounts') {
      tabHtml = '<div class="scene-actions direct-grant-account-link"><a class="v2-btn v2-btn-primary" href="/admin#direct-grant" data-staff-icon="zap">极速建档授权</a></div><div data-adm-rbac-host></div>';
    } else if (localUi.activeTab === 'users') {
      tabHtml = renderUsers();
    } else if (localUi.activeTab === 'lessons') {
      tabHtml = renderLessonBoard();
    } else if (localUi.activeTab === 'codes') {
      tabHtml = '<div data-adm-membership-host></div>';
    } else {
      const bd = localUi.boardData || { aggregatedNodes: [], dispatches: [], secondReviewQueue: [], summary: {} };
      const aggNodes = localUi.subjectFilter === 'all'
        ? Object.keys(subjects).flatMap(subject => (bd.aggregatedNodes || []).filter(node => node.subjectKey === subject))
        : (bd.aggregatedNodes || []);
      const selectedCnt = localUi.selectedNodeIds.size;

      tabHtml = `
        <section class="v2-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
            <div>
              <h3 style="margin:0 0 4px;font-size:18px;font-weight:800;">按科聚合红灯派单台（按卡壳人数从高到低排序）</h3>
              <p style="margin:0;font-size:13.5px;color:var(--text-sub);">
                当前待面授攻坚红灯考点 <strong>${bd.summary?.totalRedNodes || 0}</strong> 个 · 累计呼叫 <strong>${bd.summary?.totalHelpRequests || 0}</strong> 人次 · 待二次复盘 <strong>${bd.summary?.secondReviewCount || 0}</strong> 条
              </p>
            </div>
            <button type="button" class="v2-btn v2-btn-sm" id="admRefreshBoardBtn" data-staff-icon="refresh-cw" data-staff-tool>刷新数据</button>
          </div>

          <div class="v2-filter-row" style="justify-content:space-between;">
            <label>学员类别<select id="admDispatchCategorySelect" class="v2-select">
              <option value="all">全部面授类别</option>${Object.entries(scenes).filter(([key]) => !['online_member', 'qbank_practice'].includes(key)).map(([key, label]) =>
                `<option value="${key}"${key === localUi.categoryFilter ? ' selected' : ''}>${label}</option>`).join('')}</select></label>
            <div class="v2-tab-pills">
              ${subjTabs.map(([key, label]) => `
                <button type="button" class="v2-tab-pill ${localUi.subjectFilter === key ? 'active' : ''}" data-adm-subj="${key}">
                  ${label}
                </button>
              `).join('')}
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <label>讲义署名 <input id="admTeacherNameInput" class="v2-input" style="width:140px;" value="${esc(localUi.teacherName)}" placeholder="仅用于讲义"></label>
              <small>署名不会修改教师绑定。请在账号管理中分配授课老师。</small>
              <button type="button" class="v2-btn v2-btn-primary" id="admDispatchHandoutBtn" ${selectedCnt === 0 ? 'disabled' : ''}>
                勾选考点 (${selectedCnt}) ➔ 一键生成《面授攻坚讲义》
              </button>
            </div>
          </div>

          ${localUi.loadingBoard ? skeleton('正在聚合学员红灯记录') : `
            <div style="overflow-x:auto;margin-top:10px;">
              <table class="v2-table">
                <thead>
                  <tr>
                    <th style="width:46px;">勾选</th>
                    <th style="width:72px;">科目</th>
                    <th>待面授攻坚红灯考点</th>
                    <th style="width:92px;">卡壳人数</th>
                    <th>涉及学员姓名与错题编号</th>
                    <th>卡壳原因标签</th>
                  </tr>
                </thead>
                <tbody>
                  ${aggNodes.length ? aggNodes.map((nd, index) => {
                    const checked = localUi.selectedNodeIds.has(nd.nodeId);
                    const startsGroup = localUi.subjectFilter === 'all' && aggNodes[index - 1]?.subjectKey !== nd.subjectKey;
                    return `
                      ${startsGroup ? `<tr><th colspan="6" scope="rowgroup">${esc(nd.subjectLabel)}</th></tr>` : ''}
                      <tr>
                        <td><input type="checkbox" data-adm-node-chk="${esc(nd.nodeId)}" aria-label="勾选${esc(nd.nodeTitle)}" ${checked ? 'checked' : ''}></td>
                        <td><span class="v2-badge blue">${esc(nd.subjectLabel)}</span></td>
                        <td>
                          <strong>${esc(nd.nodeTitle)}</strong>
                          ${nd.chapterTitle ? `<div style="font-size:12px;color:var(--text-muted);">${esc(nd.chapterTitle)}</div>` : ''}
                        </td>
                        <td><span class="v2-badge red">${nd.stuckCount} 人卡壳</span></td>
                        <td style="font-size:13px;">
                          ${nd.students.map(s => `
                            <div style="margin-bottom:3px;">
                              ${s.categoryLabel || scenes[assignedCategory(s)] ? `<span class="v2-badge blue">${esc(s.categoryLabel || scenes[assignedCategory(s)])}</span> ` : ''}<strong>${esc(s.studentName)}</strong>
                              ${s.wrongQIds?.length ? `<span style="color:var(--brand-primary);">[错题: ${esc(s.wrongQIds.join(', '))}]</span>` : ''}
                              ${s.studentId?`<button type="button" class="v2-btn v2-btn-sm" data-official-placement="${esc(s.studentId)}" data-subject="${esc(nd.subjectKey)}">正式派师</button>`:''}
                          ${s.status === 'second_review' ? '<span class="v2-badge red">待二次复盘</span>' : ''}
                            </div>
                          `).join('')}
                        </td>
                        <td style="font-size:12.5px;">
                          ${Object.entries(nd.tagCounts || {}).map(([tg, cnt]) => `<span class="v2-badge gray" style="margin:2px;">${esc(tg)} ×${cnt}</span>`).join('')}
                        </td>
                      </tr>
                    `;
                  }).join('') : '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:20px;">当前科目暂无待面授攻坚红灯请求</td></tr>'}
                </tbody>
              </table>
            </div>
          `}
        </section>

        ${localUi.lastDispatchResult ? `
          <section class="v2-card" style="border:2px solid var(--light-green);background:var(--light-green-bg);">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
              <div>
                <span class="v2-badge green">已派发《面授攻坚讲义》· 零 AI 损耗直出</span>
                <h3 style="margin:6px 0 4px;font-size:18px;font-weight:800;">${esc(localUi.lastDispatchResult.dispatch.title)}</h3>
                <p style="margin:0;font-size:13.5px;color:var(--text-sub);">
                  讲义署名 ${esc(localUi.lastDispatchResult.dispatch.teacherName)}（任教关系见正式派师） ｜ 包含 ${(localUi.lastDispatchResult.dispatch.units || []).length} 个红灯考点（每考点含母题、零基础推导、九维解析及 2 道同源变式验收题）
                </p>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="button" class="v2-btn v2-btn-primary v2-btn-sm" id="admDownloadNewDocxBtn" data-staff-icon="file-down">下载 Word (.docx)</button>
                <button type="button" class="v2-btn v2-btn-sm" id="admPrintNewHandoutBtn" data-staff-icon="printer">直接打印网页版讲义</button>
              </div>
            </div>
          </section>
        ` : ''}

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px;">
          <section class="v2-card">
            <h3 style="margin:0 0 10px;font-size:16.5px;font-weight:800;">已派发《面授攻坚讲义》与交付验收追踪</h3>
            ${(bd.dispatches || []).length ? (bd.dispatches || []).map(d => `
              <div style="border:1px solid var(--border-main);border-radius:10px;padding:10px 12px;margin-bottom:8px;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                  <strong>${esc(d.title)}</strong>
                  <span class="v2-badge ${d.effectiveDeliveryCount > 0 ? 'green' : 'blue'}">
                    有效交付 ${d.effectiveDeliveryCount} 次 / 复盘 ${d.secondReviewCount} 次
                  </span>
                </div>
                <div style="font-size:12.5px;color:var(--text-muted);margin:4px 0 8px;">
                  讲义署名 ${esc(d.teacherName)} ｜ 派发时间：${esc(String(d.createdAt || '').slice(0, 16))}
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="v2-btn v2-btn-sm" data-adm-dl-disp="${esc(d.dispatchId)}" data-staff-icon="file-down" data-staff-tool>下载 .docx</button>
                  <button type="button" class="v2-btn v2-btn-sm" data-adm-print-disp="${esc(d.dispatchId)}" data-staff-icon="printer" data-staff-tool>打印网页版</button>
                  ${d.status === 'awaiting_lecture'
                    ? `<button type="button" class="v2-btn v2-btn-sm v2-btn-primary" data-adm-lectured="${esc(d.dispatchId)}" data-staff-icon="check" data-staff-tool data-staff-tone="success">确认已面授</button>`
                    : ''}
                </div>
              </div>
            `).join('') : '<div style="font-size:13.5px;color:var(--text-muted);">暂无已派发讲义记录</div>'}
          </section>

          <section class="v2-card">
            <h3 style="margin:0 0 10px;font-size:16.5px;font-weight:800;">待二次复盘列表（课后验收 &lt; 80%）</h3>
            ${(bd.secondReviewQueue || []).length ? (bd.secondReviewQueue || []).map(item => `
              <div style="border:1px solid var(--light-red-border);background:var(--light-red-bg);border-radius:10px;padding:10px 12px;margin-bottom:8px;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                  <strong>${esc(item.studentName)} · ${esc(item.nodeTitle)}</strong>
                  <span class="v2-badge red">上次验收 ${item.lastAccuracy ?? 0}%</span>
                </div>
                <div style="font-size:12.5px;color:var(--text-sub);margin-top:4px;">
                  科目：${esc(item.subjectLabel)} ｜ 已自动保留红灯等待授课老师二次复盘
                </div>
              </div>
            `).join('') : '<div class="notice-box">当前暂无待二次复盘的红灯记录。</div>'}
          </section>
        </div>
      `;
    }

    rootEl.innerHTML = `<div class="staff-admin" data-admin-panel>
      <header class="staff-admin-head"><h1>教务工作台</h1><div class="staff-tools" role="group" aria-label="教务操作">
        <button type="button" class="v2-btn" data-admin-password data-staff-icon="key-round">修改管理员密码</button>
        <button type="button" class="v2-btn" data-admin-errata data-staff-icon="file-pen-line">教研内容勘误待处理 <span class="shell-light-stat">—</span></button>
        <button type="button" class="v2-btn" data-admin-reload data-staff-icon="refresh-cw" data-staff-tool ${localUi.workbenchLoading ? 'disabled' : ''}>更新待办</button>
      </div></header>
      ${localUi.activeTab === 'today' ? workbenchMarkup() : ''}
      <nav class="staff-admin-nav" aria-label="教务栏目">
        ${adminTabs.map(([tab, label, icon]) => `<button type="button" data-adm-tab="${tab}" data-staff-icon="${icon}" aria-pressed="${localUi.activeTab === tab}">${label}</button>`).join('')}
      </nav>
      ${tabHtml}</div>`;
    if (restoreTab) rootEl.querySelector(`[data-adm-tab="${restoreTab}"]`)?.focus({ preventScroll: true });

    bindJingjiangEntry(rootEl);
    window.ContentFeedback?.mountAdmin(rootEl.querySelector('[data-admin-errata]'));
    rootEl.querySelector('[data-admin-password]')?.addEventListener('click', () => window.MingshiV2Modules.ModuleAdminAccounts.openPassword());
    rootEl.querySelector('[data-admin-reload]')?.addEventListener('click', () => void loadWorkbench(rootEl));
    rootEl.querySelectorAll('[data-admin-queue]').forEach(button => button.addEventListener('click', () => openQueue(rootEl, button.dataset.adminQueue, button)));
    const artMock = window.MingshiV2Components?.ArtMock;
    rootEl.querySelector('[data-admin-art-teaching]')?.addEventListener('click', event =>
      window.MingshiV2Components?.ArtTeaching?.open(event.currentTarget));
    rootEl.querySelectorAll('[data-admin-art-mock]').forEach(button => button.addEventListener('click',
      () => artMock?.openStaff(button, button.dataset.adminArtMock)));
    artMock?.mountAssets(rootEl.querySelector('[data-admin-art-mock-assets]'));
    mountManualEditor(rootEl);
    rootEl.querySelectorAll('[data-admin-asset-tab]').forEach(button => button.addEventListener('click', () => {
      localUi.assetTab = button.dataset.adminAssetTab;
      renderContent(rootEl, store.getState());
      rootEl.querySelector(`[data-admin-asset-tab="${localUi.assetTab}"]`)?.focus();
    }));
    bindIntake(rootEl);
    rootEl.querySelectorAll('[data-adm-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        localUi.activeTab = btn.getAttribute('data-adm-tab');
        rememberPanel();
        if(localUi.activeTab!=='lessons'&&new URLSearchParams(location.search).get('tab')==='lessons')history.replaceState(null,'','/admin#/admin');
        if (window.location.pathname === '/admin' && (localUi.activeTab === 'direct' || window.location.hash === '#direct-grant')) {
          window.history.pushState(null, '', localUi.activeTab === 'direct' ? '/admin#direct-grant' : '/admin#/admin');
          const nav = document.getElementById('v2TopNavRoot');
          if (nav) window.MingshiV2Components?.TopNav?.render(nav, store.getState());
        }
        if(localUi.activeTab==='today')rootEl.scrollIntoView({block:'start'});
        if (localUi.activeTab === 'direct') return renderContent(rootEl, store.getState());
        if (localUi.activeTab === 'codes') renderContent(rootEl,store.getState());
        else if (localUi.activeTab === 'users') loadUsers(rootEl);
        else if (localUi.activeTab === 'lessons') {
          void loadLessonStudents(rootEl);
          if (localUi.lessonStudentId && !localUi.lessonLoading) void loadLessonBoard(rootEl, { clear:true });
        } else if (localUi.activeTab === 'today' && !localUi.workbench) {
          renderContent(rootEl,store.getState());
          void loadWorkbench(rootEl);
        } else if (['accounts', 'today', 'summary', 'inventory', 'referrals','settings'].includes(localUi.activeTab)) renderContent(rootEl,store.getState());
        else loadDispatchBoard(rootEl);
      });
    });
    const onProfileSaved = change => refreshStudentProfile(rootEl, change);
    if (localUi.activeTab === 'direct') {
      window.MingshiV2Modules.ModuleAdminDirectGrant?.render(rootEl.querySelector('[data-adm-direct-host]'), onProfileSaved,localUi.sourceKey||'');
      localUi.sourceKey='';
    } else if (localUi.activeTab === 'referrals') {
      window.MingshiV2Modules.ModuleAdminReferrals?.render(rootEl.querySelector('[data-adm-referral-host]'));
    } else if (localUi.activeTab === 'accounts') {
      window.MingshiV2Modules.ModuleAdminAccounts.render(rootEl.querySelector('[data-adm-rbac-host]'),onProfileSaved,localUi.placementTarget);
      localUi.placementTarget=null;
    } else {
      studentProfile()?.bind(rootEl, onProfileSaved);
    }
    if (localUi.activeTab === 'today') bindAdminOperations(rootEl);
    if (localUi.activeTab === 'summary') {
      const host = rootEl.querySelector('[data-admin-summary]');
      const owner = adminOwner();
      host.dataset.owner = owner || '';
      const mount = async () => {
        if (window.MingshiV2Api.getSessionAuth()?.trial) {
          host.textContent = '请使用正式管理员账号查看总体汇总。';
          return;
        }
        host.innerHTML = skeleton('正在读取总体汇总', 3);
        try {
          const { mountSummary } = await import('/frontend/components/admin-summary.js?v=sha256-6925eef9f6457352b6cc');
          if (host.isConnected && isAdmin() && owner === adminOwner()) {
            mountSummary(host,window.MingshiV2Api);
            if (window.matchMedia('(max-width: 665px)').matches) host.scrollIntoView({block:'start'});
          }
        } catch {
          if (!host.isConnected) return;
          host.innerHTML = '<p role="alert">总体汇总加载失败。</p><button type="button" class="v2-btn">重试</button>';
          host.querySelector('button').onclick = mount;
        }
      };
      void mount();
    }
    if(localUi.activeTab==='settings')bindMaintenance(rootEl);
    if (localUi.activeTab === 'codes') {
      void window.MingshiV2Modules.ModuleAdminAccounts.renderMembership(rootEl.querySelector('[data-adm-membership-host]'));
    }
    if (localUi.activeTab === 'lessons') {
      bindLessonBoard(rootEl);
      const hotspots = rootEl.querySelector('[data-adm-deeptutor-hotspots]');
      if (hotspots) window.MingshiV2Modules.ModuleDeepTutor?.renderHotspots(hotspots, localUi.lessonStudentId);
      window.MingshiV2Modules.ModuleAdminReview.render(rootEl.querySelector('[data-adm-plan-review]'),localUi.lessonBoard,{
        onSaved:() => loadLessonBoard(rootEl)
      });
    }

    rootEl.querySelector('#admUserSearchForm')?.addEventListener('submit', ev => {
      ev.preventDefault();
      localUi.usersQuery = String(new FormData(ev.currentTarget).get('query') || '').trim();
      loadUsers(rootEl);
    });
    rootEl.querySelector('#admMoreUsersBtn')?.addEventListener('click', () => loadUsers(rootEl, true));
    rootEl.querySelectorAll('[data-adm-user]').forEach(row => {
      const scene = row.querySelector('[data-adm-user-scene]');
      const bindings = row.querySelector('[data-adm-user-binding]');
      const student = localUi.users.find(user => user.studentId === row.dataset.admUser);
      const targetDraft=row.querySelector('[data-adm-target]');
      if(targetDraft)targetDraft.oninput=()=>{
        const dirty=targetDraft.value!==targetDraft.defaultValue;
        targetDraft.dataset.dirty=dirty?'1':'';
        row.querySelector('[data-adm-save-user]').textContent=dirty?'保存未提交修改':'保存';
      };
      if (student) family()?.renderRow(row.querySelector('[data-adm-family-code]'), student);
      window.MingshiV2Modules.ModuleAdminAccounts?.bindParentLink?.(row, row.dataset.admUser);
      row.querySelector('[data-adm-user-hotspots]').addEventListener('click', event => openUserHotspots(rootEl, row.dataset.admUser, event.currentTarget));
      row.querySelector('[data-adm-user-membership]').addEventListener('click', event => {
        if (student) window.MingshiV2Modules.ModuleAdminAccounts.openStudentMembership(student, event.currentTarget);
      });
      scene.addEventListener('change', () => {
        const selected = [...bindings.querySelectorAll('input:checked')].map(input => input.value);
        bindings.innerHTML = subjectBindings('data-adm-user-subjects', scene.value, selected);
      });
      row.querySelector('[data-adm-save-user]').addEventListener('click', async ev => {
        const button = ev.currentTarget;
        const userScene = scene.value;
        const subjectKeys = [...bindings.querySelectorAll('input:checked')].map(input => input.value);
        button.disabled = true;
        try {
          const studentId = row.dataset.admUser;
          const targetInput = row.querySelector('[data-adm-target]');
          const targetScore = targetInput.valueAsNumber;
          if (!targetInput.reportValidity() || !Number.isInteger(targetScore)) throw new Error('请输入有效目标分。');
          const prior = localUi.users.find(entry => entry.studentId === studentId);
          const changed=prior&&(assignedCategory(prior)!==userScene||
            [...(prior.subjectKeys||[])].sort().join(',')!==[...subjectKeys].sort().join(','));
          if(changed){
            const {rows=[]}=await window.MingshiV2Api.requestJson('/api/admin/accounts/affected?'+new URLSearchParams({studentId}));
            if(rows.length&&!await window.MrxuDialogs.ask({title:'核对转班与报名科目',destructive:true,accept:'确认修改并复查预约',
              detail:[(prior.displayAlias||'学员')+' · '+studentId+' 现有 '+rows.length+' 节预约，需要同步核对：',
              ...rows.map(r=>[r.date,r.teacher,subjects[r.subject]||r.subject,r.lessonId||r.taskId].join(' · '))].join('\n')}))return;
          }
          const { user } = await window.MingshiV2Api.updateAdminUser({
            studentId, userScene, subjectKeys, ...(targetScore === prior?.targetScore ? {} : { targetScore })
          });
          localUi.users = localUi.users.map(entry => entry.studentId === studentId ? { ...entry, ...user } : entry);
          localUi.boardData = null;
          window.MingshiV2App?.toast?.('学员工作台已更新', 'success');
          renderContent(rootEl, store.getState());
        } catch (err) {
          window.MingshiV2App?.toast?.(err.message || '保存学员场景失败', 'warn');
        } finally {
          button.disabled = false;
        }
      });
    });

    rootEl.querySelector('#admRefreshBoardBtn')?.addEventListener('click', () => loadDispatchBoard(rootEl));
    rootEl.querySelector('#admDispatchCategorySelect')?.addEventListener('change', ev => {
      localUi.categoryFilter = ev.target.value;
      localUi.boardData = null;
      localUi.selectedNodeIds.clear();
      loadDispatchBoard(rootEl);
    });
    rootEl.querySelectorAll('[data-adm-subj]').forEach(btn => {
      btn.addEventListener('click', () => {
        localUi.subjectFilter = btn.getAttribute('data-adm-subj');
        localUi.selectedNodeIds.clear();
        loadDispatchBoard(rootEl);
      });
    });

    rootEl.querySelector('#admTeacherNameInput')?.addEventListener('input', ev => {
      localUi.teacherName = ev.target.value || '授课老师';
    });

    rootEl.querySelectorAll('[data-adm-node-chk]').forEach(chk => {
      chk.addEventListener('change', () => {
        const nid = chk.getAttribute('data-adm-node-chk');
        if (chk.checked) {
          const rows = localUi.boardData?.aggregatedNodes || [];
          const selectedSubject = rows.find(row => localUi.selectedNodeIds.has(row.nodeId))?.subjectKey;
          const nodeSubject = rows.find(row => row.nodeId === nid)?.subjectKey;
          if (selectedSubject && selectedSubject !== nodeSubject) {
            chk.checked = false;
            window.MingshiV2App?.toast?.('每份讲义请选择同一科目的考点', 'warn');
            return;
          }
          if (localUi.selectedNodeIds.size >= 10) {
            chk.checked = false;
            window.MingshiV2App?.toast?.('每份讲义最多选择 10 个考点', 'warn');
            return;
          }
          localUi.selectedNodeIds.add(nid);
        } else localUi.selectedNodeIds.delete(nid);
        preserveSelected();
        renderContent(rootEl, store.getState());
      });
    });

    rootEl.querySelector('#admDispatchHandoutBtn')?.addEventListener('click', async ev => {
      const btn = ev.currentTarget;
      const nodeIds = [...localUi.selectedNodeIds];
      if (!nodeIds.length) return;
      const subjectKey = localUi.boardData?.aggregatedNodes?.find(node => node.nodeId === nodeIds[0])?.subjectKey;
      btn.disabled = true;
      btn.textContent = '正在打包生成讲义...';
      try {
        const res = await window.MingshiV2Api.createAdminDispatchHandout({
          subjectKey: subjectKey || localUi.subjectFilter,
          nodeIds,
          ...(localUi.categoryFilter === 'all' ? {} : { category: localUi.categoryFilter }),
          teacherName: localUi.teacherName || '授课老师'
        });
        localUi.lastDispatchResult = res;
        localUi.selectedNodeIds.clear();
        window.MingshiV2App?.toast?.('《面授攻坚讲义》已生成并派发！', 'success');
        await loadDispatchBoard(rootEl);
      } catch (err) {
        window.MingshiV2App?.toast?.(err.message || '生成讲义失败', 'danger');
      } finally {
        btn.disabled = false;
      }
    });

    rootEl.querySelector('#admDownloadNewDocxBtn')?.addEventListener('click', async () => {
      const d = localUi.lastDispatchResult?.dispatch;
      if (d?.dispatchId) {
        await window.MingshiV2Api.downloadDispatchDocx(d.dispatchId, localUi.lastDispatchResult?.docxFileName || '面授攻坚讲义.docx');
      }
    });

    rootEl.querySelector('#admPrintNewHandoutBtn')?.addEventListener('click', () => {
      printDispatchHandoutHtml(localUi.lastDispatchResult?.dispatch);
    });

    rootEl.querySelectorAll('[data-adm-lectured]').forEach(button => button.addEventListener('click', async () => {
      button.disabled = true;
      try {
        await window.MingshiV2Api.requestJson('/api/v1/combat/admin/dispatch-mark-lectured', {
          method: 'POST', body: { dispatchId: button.dataset.admLectured }
        });
        await loadDispatchBoard(rootEl);
      } catch (error) {
        window.MingshiV2App.toast(error.message || '确认面授未保存。', 'warn');
        button.disabled = false;
      }
    }));

    rootEl.querySelectorAll('[data-adm-dl-disp]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-adm-dl-disp');
        await window.MingshiV2Api.downloadDispatchDocx(id, `面授攻坚讲义_${id}.docx`);
      });
    });

    rootEl.querySelectorAll('[data-adm-print-disp]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-adm-print-disp');
        const res = await window.MingshiV2Api.fetchDispatchHandout(id).catch(() => null);
        if (res?.dispatch) printDispatchHandoutHtml(res.dispatch);
      });
    });

  }

  function render(rootEl, state) {
    const owner = adminOwner();
    if (localUi.workbenchOwner !== owner) {
      manualEditor = null;
      insertAnchor = null;
      localUi.workbenchOwner = owner;
      localUi.workbench = null;
      localUi.workbenchLoading = false;
      localUi.workbenchError = '';
      warmUsers = null;
      localUi.activeTab = 'today';
      localUi.assetTab = 'summary';
      localUi.users = [];
      localUi.usersQuery = '';
      localUi.usersLoaded = localUi.usersLoading = localUi.usersHasMore = false;
      localUi.lessonStudents = [];
      localUi.lessonAssignmentsAvailable = null;
      localUi.lessonStudentsLoaded = localUi.lessonStudentsLoading = false;
      localUi.lessonQuery = localUi.lessonStudentId = localUi.lessonError = '';
      localUi.lessonBoard = null;
      localUi.lessonLoading = false;
      localUi.lessonRequest++;
      restorePanel();
    }
    const navQuery=new URLSearchParams(location.search);
    if (navQuery.get('tab')==='lessons' && localUi.lessonStudentId!==navQuery.get('studentId') && /^[\w.:-]{1,128}$/.test(navQuery.get('studentId')||'')) {
      localUi.activeTab='lessons';
      localUi.lessonStudentId=navQuery.get('studentId');
      const requested=navQuery.get('lessonId');
      queueMicrotask(async()=>{
        if (!isAdmin() || localUi.activeTab!=='lessons') return;
        await loadLessonBoard(rootEl,{clear:true});
        if (requested) [...rootEl.querySelectorAll('[data-adm-lesson]')].find(row=>row.dataset.admLesson===requested)
          ?.querySelector('[data-adm-lesson-operations]')?.click();
      });
    }
    if (window.location.pathname === '/admin') {
      if (window.location.hash === '#direct-grant') localUi.activeTab = 'direct';
      else if (localUi.activeTab === 'direct') localUi.activeTab = 'today';
    }
    renderContent(rootEl, state);
    if (isAdmin() && !jingjiangRoute()) {
      if (localUi.activeTab !== 'summary' && !localUi.workbench && !localUi.workbenchError) void loadWorkbench(rootEl);
      if (localUi.activeTab === 'today') prefetchUsers(rootEl);
      if (localUi.activeTab === 'users' && !localUi.usersLoaded && !localUi.usersLoading) {
        loadUsers(rootEl);
      } else if (localUi.activeTab === 'lessons' && !localUi.lessonStudentsLoaded && !localUi.lessonStudentsLoading) {
        loadLessonStudents(rootEl);
        if(localUi.lessonStudentId&&!localUi.lessonBoard&&!localUi.lessonLoading&&!navQuery.has('studentId'))void loadLessonBoard(rootEl);
      } else if (localUi.activeTab === 'dispatch' && !localUi.boardData && !localUi.loadingBoard) {
        loadDispatchBoard(rootEl);
      }
    }
  }

  function openExpiryNotice(students, opener) {
    const dialog = document.createElement('dialog');
    dialog.className = 'workbench-drawer';
    dialog.dataset.wyjDrawer = '';
    dialog.setAttribute('aria-label', '近期即将到期学员');
    dialog.innerHTML = `<header class="workbench-page-head"><h2>近期即将到期学员</h2>
      <button type="button" class="v2-btn" data-wyj-drawer-close data-staff-icon="x" data-staff-tool autofocus>关闭</button></header>
      <ul class="membership-admin-list">${students.map((student, index) => `<li>
        <strong>${esc(student.studentAlias || student.displayName || student.studentId)}</strong>
        <button type="button" class="v2-btn v2-btn-sm" data-expiring-student="${index}" data-staff-icon="shield-check" data-staff-tool>查看会员权益</button>
      </li>`).join('')}</ul><div data-expiring-membership></div>`;
    document.body.append(dialog);
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    const panel = dialog.querySelector('[data-expiring-membership]');
    for (const button of dialog.querySelectorAll('[data-expiring-student]')) {
      button.addEventListener('click', () => {
        const student = students[Number(button.dataset.expiringStudent)];
        const selected = document.createElement('div');
        panel.replaceChildren(selected);
        void window.MingshiV2Modules.ModuleAdminAccounts.renderStudentMembership(selected, {
          ...student, displayName: student.studentAlias || student.displayName
        }).then(() => { if (selected.isConnected) selected.scrollIntoView({ block: 'nearest' }); });
      });
    }
    window.WYJMotion.openDrawer(dialog, opener);
  }

  function openNotice(target, opener) {
    const root = document.getElementById('v2ModuleRoot');
    if (!isAdmin() || root?.dataset.activeModule !== 'admin') return;
    if (target.panel === 'expiry' && target.students?.length) {
      openExpiryNotice(target.students, opener);
    } else if (target.panel === 'dispatch') {
      root.querySelector('[data-adm-tab="dispatch"]')?.click();
      const tab = root.querySelector('[data-adm-tab="dispatch"]');
      tab?.scrollIntoView({ block: 'nearest' });
      tab?.focus({ preventScroll: true });
    } else if (target.panel === 'placement') {
      if (localUi.activeTab === 'direct') root.querySelector('[data-adm-tab="today"]')?.click();
      if (localUi.workbench?.placement) openQueue(root, 'placement', opener);
      else root.querySelector('[data-adm-tab="accounts"]')?.click();
    } else if (target.panel === 'expiry') {
      root.querySelector('[data-adm-tab="users"]')?.click();
    }
  }

  window.MingshiV2Modules = window.MingshiV2Modules || {};
  window.MingshiV2Modules.ModuleAdmin = { render, openNotice };
})();

;
/* frontend/modules/module-scene-foundation.js */
(() => {
  'use strict';

  const store = () => window.MingshiV2Store;
  const api = () => window.MingshiV2Api;
  const app = () => window.MingshiV2App;
  const esc = text => api().escapeHtml(text);
  const methodLabels = { self: '快速自评点亮', quiz: '规划定级测验', upload: '上传试卷/错题诊断' };
  const views = new Map();
  let regionData;
  let regionRequest;

  function currentGoal(state) {
    const saved = state.goalPlanning?.[state.stage] || state.goalPlanning;
    if (!saved?.stage || saved.stage === state.stage) return saved || {};
    return {};
  }

  function numeric(value) {
    if (value === '' || value === null || value === undefined) return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  }

  function makeDraft(state, goal) {
    const profile = goal.profile || {};
    return {
      province: profile.province || '湖北省',
      city: profile.city || '武汉市',
      track: profile.track || '物理类',
      localMaxScore: profile.localMaxScore || (state.stage === 'junior' ? 680 : 750),
      targetSchoolName: profile.targetSchoolName || '',
      targetCutoffScore: profile.targetCutoffScore ?? '',
      artExamType: profile.artExamType || 'unified',
      artFormulaPreset: profile.artFormulaPreset || 'province_default',
      artMajorScore: profile.artMajorScore ?? '',
      artMajorMax: profile.artMajorMax || 300,
      artCultureWeight: profile.artCultureWeight || 0.5,
      artMajorWeight: profile.artMajorWeight || 0.5
    };
  }

  function getView(state, goal) {
    const key = [state.studentId, state.sceneCategory || state.activeScene, state.stage, Boolean(state.scenePreview)].join('/');
    if (!views.has(key)) views.set(key, { calculatorOpen: false, method: '', draft: null });
    const ui = views.get(key);
    if (!ui.draft || (!ui.draftDirty && ui.goalProfile !== goal.profile)) {
      ui.goalProfile = goal.profile;
      ui.draft = makeDraft(state, goal);
      ui.customMax = Boolean(goal.profile?.localMaxScore);
    }
    return ui;
  }

  function examType(stage) {
    return { junior: 'zhongkao', senior: 'gaokao_culture', art_culture: 'gaokao_art' }[stage];
  }

  function regionsForStage(stage) {
    if (!regionData) return {};
    if (stage === 'art_culture') return regionData.artProvinceFormulas || {};
    return stage === 'junior' ? (regionData.zhongkao || {}) : (regionData.gaokaoProvinces || {});
  }

  function locationKey(state, draft) {
    return [state.stage, draft.province, draft.city, draft.track].join('/');
  }

  async function loadLocation(ui, state, rerender) {
    if (ui.locationLoading || ui.location === locationKey(state, ui.draft)) return;
    ui.locationLoading = true;
    ui.locationError = '';
    rerender();
    try {
      if (!regionData) {
        regionRequest ||= api().requestJson('/api/v1/bootstrap', { timeoutMs: 12000 })
          .then(data => {
            if (!data.regions) throw new Error('地区参考数据暂不可用。');
            regionData = data.regions;
          }).finally(() => { regionRequest = null; });
        await regionRequest;
      }
      const draft = ui.draft;
      const regions = regionsForStage(state.stage);
      if (!regions[draft.province] && Object.keys(regions).length) draft.province = Object.keys(regions)[0];
      const area = regions[draft.province];
      if (state.stage === 'junior' && !area?.cities?.[draft.city]) draft.city = Object.keys(area?.cities || {})[0] || '';
      if (state.stage === 'senior' && !area?.tracks?.includes(draft.track)) draft.track = area?.tracks?.[0] || '物理类';
      const response = await api().requestJson('/api/v1/regions/schools', {
        method: 'POST',
        body: { sprintSubType: examType(state.stage), province: draft.province, city: draft.city, track: draft.track }
      });
      ui.schools = response.schools || [];
      ui.formula = response.formula;
      if (!ui.customMax && response.localMaxScore) draft.localMaxScore = response.localMaxScore;
      ui.location = locationKey(state, draft);
    } catch (error) {
      ui.locationError = error.message || '地区参考读取失败，仍可手动填写目标线。';
    } finally {
      ui.locationLoading = false;
      rerender();
    }
  }

  function select(name, label, choices, selected, disabled = false) {
    return `<label>${label}<select class="v2-select" name="${name}" ${disabled ? 'disabled' : ''}>
      ${choices.map(([value, text]) => `<option value="${esc(value)}" ${value === selected ? 'selected' : ''}>${esc(text)}</option>`).join('')}
    </select></label>`;
  }

  function scoreField(name, label, value, { min = 0, max = 1000, required = true, raw = false } = {}) {
    const score = numeric(value);
    const displayed = raw || score === null ? value : Math.round(score);
    return `<label>${label}<input class="v2-input" name="${name}" type="number" inputmode="${raw ? 'decimal' : 'numeric'}" data-planning-score="${!raw}"
      min="${min}" max="${max}" step="${raw ? 'any' : '1'}" value="${esc(displayed)}" ${required ? 'required' : ''}></label>`;
  }

  function renderCalculator(state, ui) {
    const art = state.stage === 'art_culture';
    const draft = ui.draft;
    const regions = regionsForStage(state.stage);
    const regionKeys = Object.keys(regions);
    const area = regions[draft.province];
    const cities = Object.keys(area?.cities || {});
    const tracks = area?.tracks || ['物理类', '历史类'];
    const pairs = items => items.map(item => [item, item]);
    const schools = ui.schools || [];
    const presets = Object.entries(regionData?.artPresetRatios || { province_default: { label: '按所选省份默认折算比例' } });
    const result = ui.calculated;
    return `<details class="foundation-calc" ${ui.calculatorOpen ? 'open' : ''}>
      <summary>${art ? '按省份、院校和专业分换算' : '按省份和目标院校设分'}</summary>
      <div class="foundation-calc-form" id="foundationCalcForm">
        <fieldset class="foundation-fields" ${ui.calculating || ui.locationLoading ? 'disabled' : ''}>
          ${select('province', '省份', pairs(regionKeys.length ? regionKeys : [draft.province]), draft.province, ui.locationLoading)}
          ${state.stage === 'junior' && cities.length ? select('city', '城市', pairs(cities), draft.city, ui.locationLoading) : ''}
          ${state.stage === 'senior' ? select('track', '报考类别', pairs(tracks), draft.track, ui.locationLoading) : ''}
          ${select('schoolRef', '院校参考', [['', '选择参考院校或手动填写'], ...schools.map(school =>
            [school.name, `${school.name} · ${art ? school.avgCombined : numeric(school.avg) === null ? '—' : Math.round(Number(school.avg))} 分`])], schools.some(s => s.name === draft.targetSchoolName) ? draft.targetSchoolName : '', ui.locationLoading)}
          <label>目标院校<input class="v2-input" name="targetSchoolName" value="${esc(draft.targetSchoolName)}" maxlength="100" required></label>
          ${scoreField('targetCutoffScore', art ? '目标综合分' : '目标录取参考分', draft.targetCutoffScore, { min: 1, raw: art })}
          ${scoreField('localMaxScore', art ? '文化满分' : '当地总满分', draft.localMaxScore, { min: 1 })}
          ${art ? `${select('artExamType', '专业成绩来源', [['unified','联考'],['school','校考']], draft.artExamType)}
            ${scoreField('artMajorScore', draft.artExamType === 'school' ? '校考专业分' : '联考专业分', draft.artMajorScore, { raw: true })}
            ${scoreField('artMajorMax', '专业满分', draft.artMajorMax, { min: 1 })}
            ${select('artFormulaPreset', '文化 / 专业权重', presets.map(([id, preset]) => [id, preset.label]), draft.artFormulaPreset)}
            ${draft.artFormulaPreset === 'custom' ? `
              ${scoreField('artCultureWeight', '文化权重', draft.artCultureWeight, { min: 0.1, max: 100, raw: true })}
              ${scoreField('artMajorWeight', '专业权重', draft.artMajorWeight, { min: 0.1, max: 100, raw: true })}` : ''}` : ''}
        </fieldset>
        ${ui.locationLoading ? '<p role="status">正在读取地区与院校参考数据…</p>' : ''}
        ${ui.locationError ? `<p role="status">${esc(ui.locationError)}</p>` : ''}
        ${ui.formula?.label ? `<p>${esc(ui.formula.label)}。请以院校当年公布的规则与分数线为准。</p>` : ''}
        <div class="foundation-actions"><button type="button" class="v2-btn" data-foundation-calculate ${ui.calculating || ui.locationLoading ? 'disabled' : ''}>
          ${ui.calculating ? '正在计算…' : art ? '计算文化课最低目标分' : '核算目标与差距'}</button>
        </div>
        <div data-foundation-result aria-live="polite">
          ${result ? `<div class="foundation-calculation">
            <strong>${art ? '文化课最低目标分' : '目标分'} ${result.targetScore} 分</strong>
            ${result.calculation?.formulaDisplay ? `<p>${esc(result.calculation.formulaDisplay)}</p>` : ''}
            ${result.schoolFloor ? `<p>院校文化课参考线 ${Math.round(result.schoolFloor)} 分。</p>` : ''}
            ${!result.achievable ? '<p role="status">当前目标超过所填满分对应的可达范围。请核对分数与权重。</p>' : ''}
            <button type="button" class="v2-btn v2-btn-primary v2-btn-sm" data-foundation-apply
              ${!result.achievable ? 'disabled' : ''}>用作目标总分</button>
          </div>` : ''}
        </div>
      </div>
    </details>`;
  }

  function scopedStats(state) {
    if (isJuniorMathOnly(state)) return store().getStageOverviewStats('junior', 'math');
    if (state.activeScene !== 'weekend_burst') return store().getStageOverviewStats(state.stage);
    return store().getStageOverviewStats(state.stage, state.selectedSubject || 'math');
  }

  function isJuniorMathOnly(state) {
    return state.stage === 'junior' && state.selectedSubject === 'math' && (!state.lockedStage || store().getJuniorMathBridge?.());
  }

  function selectMethod(state, method) {
    if (Object.hasOwn(methodLabels, method)) getView(state, currentGoal(state)).method = method;
  }

  function renderSetup(root, state, { subjectKey } = {}) {
    const ui = getView(state, currentGoal(state));
    const allowStage = !state.lockedStage;
    const stageOptions = { junior: '初中', senior: '高中', art_culture: '艺考生文化课' };
    root.innerHTML = `${allowStage ? `<label class="foundation-plan-stage">规划学段 <select class="v2-select" data-planning-stage>
      ${Object.entries(stageOptions).map(([key, label]) => `<option value="${key}"${key === state.stage ? ' selected' : ''}>${label}</option>`).join('')}
    </select></label>` : ''}<div data-foundation-planner></div>`;
    root.querySelector('[data-planning-stage]')?.addEventListener('change', event => store().setStage(event.target.value));
    window.MingshiV2Modules.ModuleDynamicPlan.renderSetup(root.querySelector('[data-foundation-planner]'), state, {
      subjectKey,
      mountConverter: state.stage !== 'junior' ? (host, adapter) => mountCalculator(host, state, ui, adapter) : undefined
    });
  }

  function render(root, state, options = {}) {
    const ui = getView(state, currentGoal(state));
    const artMock = window.MingshiV2Components?.ArtMock;
    const stats = scopedStats(state);
    const juniorMath = isJuniorMathOnly(state);
    const strategicProtection = state.sceneCategory === 'art_full' || !state.lockedStage;
    const subjectKeys = juniorMath ? ['math'] : state.activeScene === 'weekend_burst' ? [state.selectedSubject || 'math'] : undefined;
    const rerender = () => {
      if (root.isConnected) render(root, store().getState(), options);
      else if (store().getState().activeModule === 'lights') app()?.renderApp();
    };
    const closeMethod = () => { ui.method = ''; rerender(); root.querySelector('[data-foundation-method]')?.focus(); };

    root.innerHTML = `<div class="scene-foundation">
      <div class="foundation-methods" role="group" aria-label="冷启动定级">
        ${Object.entries(methodLabels).map(([id, label]) => `<button type="button" class="foundation-method" data-foundation-method="${id}"
          aria-expanded="${ui.method === id}" aria-controls="foundationMethodPanel">${label}</button>`).join('')}
        ${artMock?.artStudent(state) ? '<button type="button" class="foundation-method" data-foundation-art-mock>模考定级</button>' : ''}
      </div>
      <div class="foundation-method-panel" id="foundationMethodPanel" ${ui.method ? '' : 'hidden'}></div>
      <p class="foundation-denominator" role="status">
        <span>${juniorMath ? '初中数学 · ' : ''}已绿 ${stats.green} / 有效考点 ${stats.total}</span>
        ${strategicProtection && !juniorMath ? `<span>战略暂缓 ${stats.lockedGray} 个，已从分母剔除。</span>` : ''}
      </p>
      <div data-foundation-lights></div>
      ${options.renderExtra ? '<div data-foundation-extra></div>' : ''}
    </div>`;

    root.querySelectorAll('[data-foundation-method]').forEach(button => button.addEventListener('click', () => {
      ui.method = ui.method === button.dataset.foundationMethod ? '' : button.dataset.foundationMethod;
      rerender();
      root.querySelector(`[data-foundation-method="${ui.method}"]`)?.focus({ preventScroll: true });
    }));
    root.querySelector('[data-foundation-art-mock]')?.addEventListener('click',
      event => artMock.openStudent(event.currentTarget, 'placement'));
    const methods = root.querySelector('#foundationMethodPanel');
    if (ui.method === 'self') {
      window.MingshiV2Modules.Module2Planner.renderBaselineForm(methods, state, {
        embedded: true, selfOnly: true, subjectKeys, onClose: closeMethod, onApplied: closeMethod
      });
    } else if (ui.method === 'quiz') {
      window.MingshiV2Modules.ModuleQuickTest.render(methods, state, { embedded: true, onClose: closeMethod });
    } else if (ui.method === 'upload') {
      window.MingshiV2Modules.Module4Exam.render(methods, state, { view: 'upload', subjectKey: subjectKeys?.[0], subjectKeys });
    }
    window.MingshiV2Modules.Module1Lights.render(root.querySelector('[data-foundation-lights]'), state);
    if (options.renderExtra) options.renderExtra(root.querySelector('[data-foundation-extra]'), state);
  }

  function mountCalculator(root, state, ui, adapter) {
    const redraw = () => ui.redrawCalculator();
    ui.redrawCalculator = () => {
      if (!root.isConnected) return;
      root.innerHTML = renderCalculator(state, ui);
      bindCalculator(root, state, ui, adapter, redraw);
    };
    redraw();
  }

  function bindCalculator(root, state, ui, adapter, rerender) {
    const panel = root.querySelector('.foundation-calc');
    const form = root.querySelector('#foundationCalcForm');
    const result = root.querySelector('[data-foundation-result]');
    panel.addEventListener('toggle', () => {
      if (!panel.isConnected) return;
      ui.calculatorOpen = panel.open;
      if (panel.open && !ui.locationError) loadLocation(ui, state, rerender);
    });
    form.addEventListener('input', event => {
      const field = event.target.name;
      ui.draftDirty = true;
      const value = numeric(event.target.value);
      if (event.target.dataset.planningScore === 'true' && value !== null) event.target.value = Math.round(value);
      if (field in ui.draft) ui.draft[field] = event.target.value;
      if (field === 'localMaxScore') ui.customMax = true;
      ui.calculated = null;
      result.replaceChildren();
    });
    form.addEventListener('change', event => {
      const { name, value } = event.target;
      const draft = ui.draft;
      if (name === 'schoolRef') {
        const school = (ui.schools || []).find(item => item.name === value);
        draft.targetSchoolName = school?.name || '';
        const reference = numeric(school?.avgCombined ?? school?.avg);
        draft.targetCutoffScore = reference === null ? '' : state.stage === 'art_culture' ? reference : Math.round(reference);
        rerender();
      }
      if (['province', 'city', 'track'].includes(name)) {
        ui.customMax = false;
        ui.schools = [];
        ui.formula = null;
        loadLocation(ui, state, rerender);
      }
      if (['artExamType', 'artFormulaPreset'].includes(name)) rerender();
    });
    const calculate = async () => {
      if (ui.calculating || ui.locationLoading || [...form.querySelectorAll('input[required]')].some(input => !input.reportValidity())) return;
      const draft = ui.draft;
      const art = state.stage === 'art_culture';
      const profile = {
        ...draft,
        targetSchoolName: draft.targetSchoolName.trim(),
        localMaxScore: Number(draft.localMaxScore),
        targetCutoffScore: Number(draft.targetCutoffScore),
        artMajorScore: numeric(draft.artMajorScore),
        artMajorMax: Number(draft.artMajorMax),
        artCultureWeight: Number(draft.artCultureWeight),
        artMajorWeight: Number(draft.artMajorWeight)
      };
      if (!profile.targetSchoolName || (art && profile.artMajorScore > profile.artMajorMax)) {
        app()?.toast('请检查院校名称和专业成绩，专业分须在满分范围内。', 'warn');
        return;
      }
      ui.calculating = true;
      ui.calculated = null;
      rerender();
      try {
        const response = await api().requestJson('/api/v1/profile/calculate', {
          method: 'POST',
          body: {
            ...profile,
            stage: art ? 'senior' : state.stage,
            enrollmentCategory: 'graduation_sprint',
            sprintSubType: examType(state.stage),
            baselineScore: adapter.getBaseline(),
            studyRhythm: state.studyMode
          }
        });
        const calculation = response.artCalculation;
        const rawTarget = numeric(art ? calculation?.requiredCultureTarget : response.plan?.effectiveTargetScore);
        if (rawTarget === null) throw new Error('目标分暂不可计算。');
        const schoolFloor = art ? numeric(ui.schools?.find(school => school.name === profile.targetSchoolName)?.cultureFloor) : null;
        const calculatedScore = Math.max(rawTarget, schoolFloor || 0);
        ui.calculated = {
          targetScore: Math.round(calculatedScore),
          profile,
          calculation,
          schoolFloor,
          achievable: calculation?.achievable !== false && calculatedScore <= profile.localMaxScore
        };
      } catch (error) {
        app()?.toast(error.message || '目标分计算失败，请重试。', 'warn');
      } finally {
        ui.calculating = false;
        rerender();
      }
    };
    form.querySelector('[data-foundation-calculate]').addEventListener('click', calculate);
    form.addEventListener('keydown', event => {
      if (event.key === 'Enter' && event.target.tagName === 'INPUT') {
        event.preventDefault();
        calculate();
      }
    });
    root.querySelector('[data-foundation-apply]')?.addEventListener('click', () => {
      if (!ui.calculated?.achievable) return;
      adapter.onApply(ui.calculated.targetScore);
    });
  }

  window.MingshiV2Modules = window.MingshiV2Modules || {};
  window.MingshiV2Modules.ModuleSceneFoundation = { render, renderSetup, selectMethod };
})();

