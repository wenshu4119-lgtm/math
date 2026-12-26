(() => {
  'use strict';

  const api = () => window.MingshiV2Api;
  const esc = value => api().escapeHtml(value ?? '');
  const requiredSubjects = ['cn', 'math', 'en'];
  const firstSubjects = { hist: '历史', phys: '物理' };
  const otherSubjects = { geo: '地理', politics: '政治', chem: '化学', bio: '生物' };
  const labels = { cn: '语文', math: '数学', en: '英语', ...firstSubjects, ...otherSubjects };

  function actions(studentId) {
    if (!studentId) return '';
    return `<button type="button" class="v2-btn v2-btn-sm" data-edit-student-profile="${esc(studentId)}" data-staff-icon="pencil" data-staff-tool>编辑资料</button>
      <details class="account-risk-zone"><summary>高危操作</summary><button type="button" class="v2-btn v2-btn-sm v2-btn-danger" data-delete-student-profile="${esc(studentId)}" data-staff-icon="trash-2" data-staff-tool data-staff-tip="永久删除学员" data-staff-tone="danger">删除</button></details>`;
  }

  function cycleLabel(cycle) {
    if (!cycle) return '';
    if (cycle.phase === 'upcoming') return '尚未开班';
    return `Week ${cycle.week} · Day ${cycle.currentLearningDay}`;
  }

  function subjectInputs(student) {
    const selected = student.subject_keys || [];
    if (!student.is_art) {
      const summary = selected.map(key => labels[key] || key).join('、');
      return summary ? `<p>报名科目 · ${esc(summary)}</p>` : '';
    }
    const choices = (set, type) => Object.entries(set).map(([key, label]) =>
      `<label><input type="${type}" name="elective_subjects" value="${key}"${selected.includes(key) ? ' checked' : ''}> ${label}</label>`).join('');
    return `<fieldset class="admin-enrolled-subjects">
      <legend>艺考文化课选科组合</legend>
      <p>必修 · 语文、数学、英语</p>
      <p>首选一科</p><div class="admin-enrolled-options">${choices(firstSubjects, 'radio')}</div>
      <p>再选两科</p><div class="admin-enrolled-options">${choices(otherSubjects, 'checkbox')}</div>
    </fieldset>`;
  }

  function editForm(student) {
    const inputs = (name, title, type, attributes = '') =>
      `<label>${title}<input type="${type}" class="v2-input" name="${name}" value="${esc(student[name])}" ${attributes}></label>`;
    const scoreMax = student.is_art ? 750 : 1000;
    const effectiveStart = student.cycle?.startDate;
    const codeNote = student.access_code ? '' : student.has_access_code
      ? '已有访问码。可输入新码或点击重新生成。' : '可手动设置或重新生成访问码。';
    return `<form class="admin-student-profile-form">
      <p class="admin-student-profile-meta">${esc(student.student_id)}${student.cycle ? ' · ' + esc(cycleLabel(student.cycle)) : ''}</p>
      ${effectiveStart && effectiveStart !== student.start_date ? `<p class="admin-student-profile-meta">教学周期从 ${esc(effectiveStart)}（周二）起算。</p>` : ''}
      <div class="role-account-fields">
        ${inputs('name', '学员姓名', 'text', 'maxlength="50" required autocomplete="off" autofocus')}
        ${inputs('note', '备注标识', 'text', 'maxlength="300" autocomplete="off"')}
        ${student.is_art ? inputs('start_date', '开班起始日期', 'date') : ''}
        ${student.art_full_card ? inputs('expires_at', '艺考全包卡有效期至', 'date') : ''}
        ${inputs('baseline_score', '冷启动摸底分数', 'number', `min="0" max="${scoreMax}" step="any"`)}
        ${inputs('target_score', '目标分数', 'number', `min="0" max="${scoreMax}" step="any"`)}
      </div>
      ${subjectInputs(student)}
      <fieldset class="admin-enrolled-subjects">
        <legend>学员访问码</legend>
        <div class="v2-filter-row">
          <input type="text" class="v2-input" name="access_code" value="${esc(student.access_code)}" aria-label="学员访问码" aria-describedby="adminStudentCodeStatus adminStudentCodeHint" autocomplete="off" spellcheck="false" maxlength="64">
          <button type="button" class="v2-btn v2-btn-sm" data-regenerate-student-code data-staff-icon="refresh-cw">重新生成</button>
        </div>
        <p id="adminStudentCodeHint">有登录账号的学员可把访问码填在密码栏。</p>
        <p id="adminStudentCodeStatus" role="status">${esc(codeNote)}</p>
        ${inputs('access_code_expires_at', '访问码有效期至', 'date')}
      </fieldset>
      <p role="alert" class="admin-student-profile-error"></p>
      <div class="scene-actions"><button type="button" class="v2-btn" data-close-student-profile>取消</button>
        <button type="submit" class="v2-btn v2-btn-primary" data-staff-icon="check">保存资料</button></div>
    </form>`;
  }

  function deleteForm(student) {
    return `<form class="admin-student-profile-form">
      <div class="admin-student-delete-warning">
        <p>累计打卡 ${Number(student.checkin_days || 0)} 天</p>
        <p>此操作会永久删除该学员、全部学习记录及家长绑定。删除后无法恢复。</p>
      </div>
      <label>删除原因<select class="v2-select" name="reason" required>
        <option value="">请选择</option><option value="duplicate">重复建档</option><option value="withdrawn">退课清理</option>
        <option value="request">本人申请</option><option value="mistake">误建档案</option>
      </select></label>
      <label>输入学员姓名确认
        <input type="text" class="v2-input" name="confirm_name" required autocomplete="off" autofocus>
      </label>
      <p role="alert" class="admin-student-profile-error"></p>
      <div class="scene-actions"><button type="button" class="v2-btn" data-close-student-profile>取消</button>
        <button type="submit" class="v2-btn v2-btn-danger" data-staff-icon="trash-2" disabled>确认彻底删除</button></div>
    </form>`;
  }

  function editChanges(form, initial, regenerate) {
    const after = new FormData(form);
    const changes = {};
    for (const [field, value] of after) {
      if (field === 'elective_subjects' || value === initial.get(field)) continue;
      if (field === 'name' && !value.trim()) throw new Error('请输入学员姓名。');
      if (field === 'access_code') {
        if (!value.trim() || regenerate) continue;
        if (!/^[A-Za-z0-9_-]{12,64}$/.test(value.trim())) throw new Error('访问码须为 12 到 64 位字母、数字、下划线或短横线。');
      }
      if (['start_date', 'expires_at', 'baseline_score', 'target_score'].includes(field) && !value) {
        throw new Error('请填写已修改的日期和分数。');
      }
      changes[field] = field.endsWith('_score') ? Number(value) : field === 'access_code_expires_at' ? value || null : value.trim();
    }
    const electives = after.getAll('elective_subjects');
    if (electives.join(',') !== initial.getAll('elective_subjects').join(',')) {
      if (electives.filter(key => key in firstSubjects).length !== 1 || electives.filter(key => key in otherSubjects).length !== 2) {
        throw new Error('请选择历史或物理中的一科，再从地理、政治、化学、生物中选择两科。');
      }
      changes.subject_keys = [...requiredSubjects, ...electives];
    }
    if (regenerate) changes.regenerate_access_code = true;
    return changes;
  }

  async function open(button, onSaved) {
    const remove = Boolean(button.dataset.deleteStudentProfile);
    const studentId = button.dataset.deleteStudentProfile || button.dataset.editStudentProfile;
    const owner = () => api().getSessionAuth()?.accountId || api().getSessionAuth()?.studentId;
    const adminId = owner();
    const isCurrent = () => api().getSessionAuth()?.role === 'admin' && owner() === adminId;
    if (!studentId || !isCurrent()) return;
    const endpoint = '/api/admin/students/' + encodeURIComponent(studentId);
    const dialog = document.createElement('dialog');
    dialog.className = 'account-dialog admin-student-profile no-print';
    dialog.setAttribute('aria-labelledby', 'adminStudentProfileTitle');
    dialog.innerHTML = `<header class="account-dialog-head">
      <h2 id="adminStudentProfileTitle">${remove ? '删除学员' : '编辑学员资料'}</h2>
      <button type="button" class="account-dismiss" aria-label="关闭" data-close-student-profile>×</button>
      </header><div data-student-profile-content>${window.MrxuStaffConsole?.skeleton('正在读取学员资料') || '<p role="status">正在读取学员资料…</p>'}</div>`;
    const content = dialog.querySelector('[data-student-profile-content]');
    const closeButton = dialog.querySelector('.account-dismiss');
    let saving = false;
    dialog.addEventListener('cancel', event => { if (saving) event.preventDefault(); });
    dialog.addEventListener('click', event => {
      if (!saving && event.target.closest('[data-close-student-profile]')) dialog.close();
    });
    dialog.addEventListener('close', () => {
      dialog.remove();
      if (button.isConnected) button.focus();
    }, { once: true });
    document.body.append(dialog);
    dialog.showModal();

    let student, affected=[];
    try {
      const info=await api().requestJson(endpoint);
      student=info.student;
      affected=info.affected||[];
      if (!dialog.open) return;
      if (!isCurrent()) return dialog.close();
      if (!student?.student_id || !student?.name) throw new Error('学员资料不完整，请刷新学员列表。');
      if (remove) {
        const title=dialog.querySelector('h2');
        title.textContent='永久删除学员？';
        dialog.classList.add('account-risk-dialog');
        const target=document.createElement('div');
        target.className='risk-identity';
        target.innerHTML=`<strong>${esc(student.name)}</strong><code>学号 ${esc(student.student_id)}</code>`;
        title.after(target);
        const affected=info.affected || [];
        content.innerHTML=`<p>${esc(student.name)}（学号 ${esc(student.student_id)}）的账号、全部学习记录、排课、家长绑定、高中数学精品练习和个人云端文件将永久清除。此操作无法撤销。</p>
          <details ${affected.length?'open':''}><summary>涉及 ${affected.length} 节待上课程</summary>
          <ul>${affected.map(s=>`<li>${esc(s.date)} · ${esc(s.teacher)} · ${esc(s.lessonId || s.taskId)}</li>`).join('')}</ul></details>
          <div class="scene-actions"><button type="button" class="v2-btn" data-close-student-profile>取消</button>
            <button type="button" class="v2-btn v2-btn-danger" data-delete-next>继续核对姓名</button></div>`;
        const approved=await new Promise(resolve=>{
          content.querySelector('[data-delete-next]').onclick=()=>resolve(true);
          dialog.addEventListener('close',()=>resolve(false),{once:true});
        });
        if (!approved || !dialog.open || !isCurrent()) return;
        title.textContent='删除学员';
        dialog.dataset.final='';
      }
      content.innerHTML = remove ? deleteForm(student) : editForm(student);
    } catch (error) {
      if (dialog.open) {
        const status = content.querySelector('[role=status]');
        status.setAttribute('role', 'alert');
        status.removeAttribute('aria-label');
        status.removeAttribute('aria-busy');
        status.textContent = error.message || '暂时无法读取学员资料。';
      }
      return;
    }

    const form = content.querySelector('form');
    if (!remove && window.ArtClassics?.settings && (student.is_art || (student.subject_keys || []).includes('cn'))) {
      const classicsBox = document.createElement('fieldset');
      classicsBox.className = 'admin-enrolled-subjects';
      classicsBox.innerHTML = '<legend>语文古诗文与二类选背</legend><div data-classic-settings></div>';
      content.append(classicsBox);
      window.ArtClassics.settings(classicsBox.querySelector('[data-classic-settings]'), student.student_id, '/api/admin/art-classic-plan');
    }
    if (!remove) {
      const quotaBox = document.createElement('fieldset');
      quotaBox.className = 'admin-enrolled-subjects';
      quotaBox.dataset.studentAiQuota = student.student_id;
      quotaBox.innerHTML = '<legend>AI 限额与本月用量</legend><div data-student-ai-quota-body role="status">正在读取 AI 用量与限额…</div>';
      content.append(quotaBox);
      const qHost = quotaBox.querySelector('[data-student-ai-quota-body]');
      const renderStudentQuota = q => {
        if (!quotaBox.isConnected || !isCurrent()) return;
        const softPct = Math.round(Number(q.limits?.softWarnRatio || 0.7) * 100);
        qHost.innerHTML = `
          <p class="admin-student-profile-meta">本月（${esc(q.yearMonth)} · ${esc(q.tierLabel)}${q.hasOverride ? ' · 已单生覆盖' : ''}）：
            讲题 <strong>${Number(q.usage?.askCount || 0)}</strong>/${Number(q.limits?.monthlyAskLimit || 0)} 次 ·
            识图 <strong>${Number(q.usage?.visionCount || 0)}</strong>/${Number(q.limits?.monthlyVisionLimit || 0)} 次 ·
            估算花费 <strong>¥${Number(q.usage?.estimatedCostCny || 0).toFixed(2)}</strong>/¥${Number(q.limits?.monthlyCostLimitCny || 0).toFixed(2)} ·
            缓存命中 <strong>${Number(q.usage?.cacheHitCount || 0)}</strong> 次</p>
          <div class="role-account-fields">
            <label>月讲题上限(次)<input type="number" class="v2-input" min="0" max="100000" step="1" data-sq-ask value="${Number(q.limits?.monthlyAskLimit || 0)}"></label>
            <label>月识图上限(次)<input type="number" class="v2-input" min="0" max="100000" step="1" data-sq-vision value="${Number(q.limits?.monthlyVisionLimit || 0)}"></label>
            <label>月费用上限(元)<input type="number" class="v2-input" min="0" max="10000" step="0.5" data-sq-cost value="${Number(q.limits?.monthlyCostLimitCny || 0)}"></label>
            <label>软警戒(%)<input type="number" class="v2-input" min="10" max="100" step="5" data-sq-warn value="${softPct}"></label>
            <label>备注(如加油包)<input type="text" class="v2-input" maxlength="200" data-sq-note value="${esc(q.overrideNote || '')}" placeholder="选填"></label>
          </div>
          <div class="scene-actions">
            <button type="button" class="v2-btn v2-btn-sm v2-btn-primary" data-sq-save>保存限额</button>
            <button type="button" class="v2-btn v2-btn-sm" data-sq-reset${q.hasOverride ? '' : ' disabled'}>恢复默认</button>
          </div>
          <p role="status" data-sq-status></p>`;
        const sqStatus = qHost.querySelector('[data-sq-status]');
        qHost.querySelector('[data-sq-save]')?.addEventListener('click', async btnEv => {
          const saveBtn = btnEv.currentTarget;
          saveBtn.disabled = true;
          sqStatus.textContent = '正在保存该生限额…';
          try {
            const body = {
              studentId: student.student_id,
              monthlyAskLimit: Math.trunc(Number(qHost.querySelector('[data-sq-ask]').value)),
              monthlyVisionLimit: Math.trunc(Number(qHost.querySelector('[data-sq-vision]').value)),
              monthlyCostLimitCny: Number(qHost.querySelector('[data-sq-cost]').value),
              softWarnRatio: Math.max(0.05, Math.min(1, Number(qHost.querySelector('[data-sq-warn]').value) / 100)),
              note: qHost.querySelector('[data-sq-note]').value.trim()
            };
            const res = await api().requestJson('/api/v1/admin/ai/student-quota', { method: 'POST', body });
            renderStudentQuota(res.quota);
            const st = qHost.querySelector('[data-sq-status]');
            if (st) st.textContent = '已保存单生限额覆盖，立即生效。';
          } catch (err) {
            if (sqStatus.isConnected) sqStatus.textContent = err.message || '保存失败。';
          } finally {
            if (saveBtn.isConnected) saveBtn.disabled = false;
          }
        });
        qHost.querySelector('[data-sq-reset]')?.addEventListener('click', async () => {
          const ok = await window.MrxuDialogs.ask({
            title: '恢复该生默认 AI 限额？',
            detail: `${student.name}（${student.student_id}）的单独覆盖限额将被清除，改回按套餐档位（${q.tierLabel}）执行。`,
            accept: '恢复默认',
            destructive: true
          });
          if (!ok || !quotaBox.isConnected || !isCurrent()) return;
          sqStatus.textContent = '正在恢复默认…';
          try {
            const res = await api().requestJson('/api/v1/admin/ai/student-quota', { method: 'POST', body: { studentId: student.student_id, reset: true } });
            renderStudentQuota(res.quota);
            const st = qHost.querySelector('[data-sq-status]');
            if (st) st.textContent = '已恢复为套餐默认限额。';
          } catch (err) {
            if (sqStatus.isConnected) sqStatus.textContent = err.message || '恢复失败。';
          }
        });
      };
      void api().requestJson('/api/v1/admin/ai/student-quota?' + new URLSearchParams({ studentId: student.student_id }), { cache: 'no-store' })
        .then(res => renderStudentQuota(res.quota))
        .catch(err => { if (qHost.isConnected) qHost.textContent = err.message || '暂无法读取 AI 限额。'; });
    }
    const submit = form.querySelector('[type=submit]');
    const errorMessage = form.querySelector('[role=alert]');
    const initial = new FormData(form);
    const editTarget=button.closest('[data-adm-user]')?.querySelector('[data-adm-target][data-dirty="1"]');
    if(!remove&&editTarget&&form.elements.target_score){
      form.elements.target_score.value=editTarget.value;
      const hint=document.createElement('p');
      hint.textContent='已带入列表中未提交的目标分，点击保存资料后生效。';
      form.elements.target_score.parentElement.after(hint);
    }
    if(!remove&&affected.length){
      const info=document.createElement('details');
      info.innerHTML=`<summary>调整班期或科目前，核对 ${affected.length} 节待上课程</summary>
        <ul>${affected.map(s=>`<li>${esc(s.date)} · ${esc(s.teacher)} · ${esc(s.lessonId||s.taskId)}</li>`).join('')}</ul>`;
      form.prepend(info);
    }
    let regenerate = false;
    const code = form.elements.access_code;
    const confirm = form.elements.confirm_name;
    const updateConfirm = () => { submit.disabled = saving || !form.elements.reason.value || confirm.value.trim() !== student.name; };
    if (confirm) {confirm.addEventListener('input',updateConfirm);form.elements.reason.onchange=updateConfirm;}
    else {
      const codeStatus = form.querySelector('#adminStudentCodeStatus');
      form.querySelector('[data-regenerate-student-code]').addEventListener('click', () => {
        regenerate = true;
        code.value = '';
        codeStatus.textContent = '保存时生成新访问码，保存后可复制。';
      });
      code.addEventListener('input', () => { regenerate = false; codeStatus.textContent = ''; });
    }
    form.querySelector('[autofocus]')?.focus();
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (saving || (remove && (!form.elements.reason.value || confirm.value.trim() !== student.name))) return;
      if (!isCurrent()) return dialog.close();
      errorMessage.textContent = '';
      try {
        const body = remove ? { confirm_name:confirm.value.trim(),reason:form.elements.reason.value,confirmed:true } : editChanges(form, initial, regenerate);
        if (!Object.keys(body).length) {
          dialog.close();
          return;
        }
        saving = true;
        closeButton.disabled = submit.disabled = true;
        if(!remove&&affected.length&&(body.subject_keys||body.start_date)){
          const detail=affected.map(s=>[s.date,s.teacher,s.lessonId||s.taskId].join(' · ')).join('\n');
          if(!await window.MrxuDialogs.ask({title:'更改学员班期或科目？',detail:student.name+' · '+studentId+'。请核对受影响的课次。\n'+detail,
            accept:'确认调整',destructive:true}))return;
        }
        if (!remove && (body.access_code || body.regenerate_access_code || body.access_code_expires_at)) {
          const accepted = await window.MrxuDialogs.ask({
            title: '变更学员访问码？',
            detail: student.name + '（' + studentId + '）的' +
              (body.access_code || body.regenerate_access_code ? '原访问码将失效' : '访问码有效期将更改') +
              '，已通过访问码登录的设备可能需要重新登录。保存后请向学员核对新凭证及有效期。',
            accept: '确认变更访问码', destructive: true
          });
          if (!accepted || !isCurrent() || !form.isConnected) return;
        }
        const result = await api().requestJson(endpoint, { method: remove ? 'DELETE' : 'PUT', body, timeoutMs: remove ? 65000 : 15000 });
        if (!isCurrent()) return dialog.close();

        const updated = result.student;
        const updatedCycle = body.start_date ? cycleLabel(updated?.cycle) : '';
        window.MingshiV2App?.toast?.(result.cleanupPending ? '学员主档已删除，精品库或云端文件仍在清理中，系统将自动重试。' : remove ? '学员及学习记录已删除。'
          : `学员资料已保存${updatedCycle ? ' · ' + updatedCycle : ''}。`, result.cleanupPending ? 'warn' : 'success');
        const newCode = updated?.access_code;
        if (regenerate && newCode) {
          content.innerHTML = `<div class="admin-student-profile-form">
            <label>已生成新访问码<input class="v2-input" readonly value="${esc(newCode)}"></label>
            <button type="button" class="v2-btn" data-close-student-profile>完成</button></div>`;
          const output = content.querySelector('input');
          output.focus();
          output.select();
        } else dialog.close();
        onSaved({ studentId: result.student_id || updated?.student_id || studentId, requestedId: studentId, removed: remove });
      } catch (error) {
        errorMessage.textContent = error.message || '操作暂未成功，请重试。';
      } finally {
        saving = false;
        closeButton.disabled = submit.disabled = false;
        if (confirm) updateConfirm();
      }
    });
  }

  function bind(root, onSaved) {
    root.querySelectorAll('[data-edit-student-profile], [data-delete-student-profile]').forEach(button =>
      button.addEventListener('click', () => void open(button, onSaved)));
  }

  window.MingshiV2Components = window.MingshiV2Components || {};
  window.MingshiV2Components.AdminStudentProfile = { actions, bind };
})();
