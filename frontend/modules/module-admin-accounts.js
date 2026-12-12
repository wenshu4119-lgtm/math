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

