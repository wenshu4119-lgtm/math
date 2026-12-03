(() => {
  'use strict';
  const api = () => window.MingshiV2Api;
  const app = () => window.MingshiV2App;
  const esc = value => api().escapeHtml(value ?? '');
  const base = '/api/v1/combat/admin/';
  const names = { cn:'语文',math:'数学',en:'英语',phys:'物理',chem:'化学',bio:'生物',hist:'历史',geo:'地理',politics:'政治' };

  function label(plan) { return plan.label || plan.subjectPlan?.label || names[plan.subject] || '全科'; }
  function render(host, board, { onSaved, teacherName } = {}) {
    if (!host || !board?.student || app()?.getSession()?.role !== 'admin') return;
    const { plans, lessons, student, parentReviews = [] } = board;
    if (!plans.length) {
      host.innerHTML = '<p class="workbench-empty">该学员尚未保存分科目标，建档定级后可审核目标与排课。</p>';
      return;
    }
    const sum = field => plans.reduce((total,plan) => total + (Number(plan[field]) || 0),0);
    const total = plans.length > 1 && student.sceneMode !== 'weekend_burst' ? {
      subject:'total', label:'全科总目标', stage:plans[0].stage, startScore:sum('startScore'), targetScore:sum('targetScore'),
      maxScore:sum('maxScore'), examDate:plans.map(plan=>plan.examDate).sort().at(-1), learningAbility:plans[0].learningAbility
    } : null;
    const scopes = new Map([...(total ? [total] : []),...plans].map(plan=>[plan.subject,plan]));
    const flagged = plans.filter(plan => plan.lagStatus === 'warning' || plan.progress?.needsAttention);
    host.innerHTML = `<section class="v2-card role-admin-review">
      <h3 class="v2-card-title">目标计划审核</h3>
      <p>测算后确认才会更新该学员的计划。已归档成绩和已上课记录可继续查阅。</p>
      <form class="v2-filter-row" data-adm-target-form>
        <label>规划范围 <select name="scope" class="v2-select">${[...scopes].map(([key,plan])=>`<option value="${esc(key)}">${esc(label(plan))}</option>`).join('')}</select></label>
        <label>目标分 <input name="target" class="v2-input" type="number" min="1" step="1" required></label>
        <label>考试截止日 <input name="examDate" type="date" class="v2-input" required></label>
        <button class="v2-btn v2-btn-primary">测算调整方案</button>
      </form><div data-adm-target-result></div>
      ${flagged.length ? `<h4>进度滞后与家长意见</h4><ul class="role-plan-reviews">${flagged.map(plan => {
        const recent = parentReviews.find(value=>value.planId === plan.planId && value.revision === plan.revision);
        const opinion = recent ? `${recent.displayName} · ${recent.decision === 'lower' ? '保稳妥降低目标' : '保目标补齐进度'} · ${recent.signedAt}` : '当前方案待家长确认';
        return `<li><strong>${esc(label(plan))} ${Math.round(plan.targetScore)} 分</strong><span>${esc(opinion)}</span>
          <div class="v2-filter-row"><button type="button" class="v2-btn v2-btn-sm" data-adm-plan-action="catchup" data-adm-plan-scope="${esc(plan.subject)}">应用补齐方案</button>
          <button type="button" class="v2-btn v2-btn-sm" data-adm-plan-action="lower" data-adm-plan-scope="${esc(plan.subject)}">审核并应用降目标</button></div></li>`;
      }).join('')}</ul>` : ''}
      ${lessons.length ? `<details class="role-batch"><summary>批量导出两小时面授讲义</summary><p>可同时选择 1–8 节，合并下载含独立 Word 文件的 ZIP。</p>
        <form data-adm-batch-form><div class="role-lesson-checks">${lessons.map((lesson,index)=>`<label><input type="checkbox" name="lesson" value="${index}"> ${esc(lesson.date || '待安排')} · ${esc(names[lesson.subjectKey] || lesson.subjectLabel)}第 ${Number(lesson.lessonNumber)} 节</label>`).join('')}</div>
        <button class="v2-btn v2-btn-sm">批量导出 Word</button><p role="status" data-adm-batch-message></p></form></details>` : ''}
    </section>`;
    const form = host.querySelector('[data-adm-target-form]');
    const result = host.querySelector('[data-adm-target-result]');
    const submit = form.querySelector('button');
    async function send(action, plan) {
      return api().requestJson(`${base}plan-manage`,{method:'POST',timeoutMs:65000,body:{studentId:student.studentId,action,plan}});
    }
    function setScope() {
      const plan = scopes.get(form.elements.scope.value);
      form.elements.target.value = plan.targetScore;
      form.elements.target.min = Math.round(plan.startScore)+1;
      form.elements.target.max = plan.maxScore;
      form.elements.examDate.value = plan.examDate || '';
      result.replaceChildren();
    }
    form.elements.scope.onchange = setScope;
    form.oninput = () => result.replaceChildren();
    setScope();
    form.onsubmit = async event => {
      event.preventDefault();
      if (submit.disabled) return;
      const plan = scopes.get(form.elements.scope.value);
      const startScore = Math.round(plan.startScore);
      const targetScore = Math.round(Number(form.elements.target.value));
      const examDate = form.elements.examDate.value;
      const learningAbility = plan.learningAbility || 'regular';
      const input = plan.subject === 'total' ? {
        stage: plan.stage, subject: plan.subject, startScore, targetScore, examDate, learningAbility,
        subjects: plans.map(row => ({ subjectKey: row.subject, startScore: row.startScore }))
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
        if (Number(form.elements.target.value) !== targetScore || form.elements.examDate.value !== examDate || form.elements.scope.value !== plan.subject) return;
        const candidate = data.preview;
        const delivery = candidate.delivery;
        const effort = delivery ? ` · 总需 ${delivery.requiredMinutes} 分钟 · 每日净学习 ${delivery.requiredDailyMinutes ?? '—'} 分钟 · ${delivery.lessonCount} 节 × 2 小时面授` : '';
        result.innerHTML = `<p role="status">${Math.round(candidate.startScore)} → ${Math.round(candidate.targetScore)} 分${esc(effort)} · ${esc(candidate.feasibility?.message)}</p>
          ${candidate.feasible ? '<button type="button" class="v2-btn v2-btn-primary" data-adm-target-commit>确认更新目标与排课</button>' : ''}`;
        result.querySelector('[data-adm-target-commit]')?.addEventListener('click', async event => {
          event.currentTarget.disabled = true;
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
