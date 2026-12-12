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
