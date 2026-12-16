(() => {
  'use strict';
  const views=new WeakMap();
  const keys=new Set(['cn','math','en','hist','geo','politics']);
  const request=(path,body)=>window.MingshiV2Api.requestJson('/api/teacher/'+path,body?{method:'POST',body}:{});
  const esc=value=>window.MingshiV2Api.escapeHtml(String(value??''));
  const labels={basic:'基础筑基档',advanced:'进阶拔高档'};

  function mount(root,studentId,subjects) {
    if (!root || !studentId) return;
    const allowed=new Set((subjects || []).map(s=>typeof s==='string'?s:s.key || s.subjectKey || s.subject));
    const view={studentId,request:0};
    views.set(root,view);
    const active=()=>root.isConnected && views.get(root)===view;
    const find=selector=>root.querySelector(selector);
    const show=(text)=>{if (active()) find('[data-round-status]').textContent=text;};
    root.innerHTML=`<div class="art-teacher-round"><div data-round-chart></div>
      <div data-round-levels></div><p role="status" data-round-status>正在核对任教学科…</p></div>`;

    async function refresh(preferred='',message='') {
      const number=++view.request;
      try {
        const data=await request('art-round-progress?'+new URLSearchParams({studentId}));
        if (!active() || number!==view.request || data.studentId!==studentId) return;
        const round=data.roundOne;
        const selectable=round.subjects.filter(s=>keys.has(s.subject) && allowed.has(s.subject));
        const render=window.MingshiV2Components?.ParentStudyReport?.progressMarkup;
        if (render) find('[data-round-chart]').innerHTML=render(round,true);
        const area=find('[data-round-levels]');
        if (!selectable.length) { area.replaceChildren();show('');return; }
        area.innerHTML=`<div class="art-level-box">
          <label>调整科目 <select data-round-subject class="v2-select">
          ${selectable.map(s=>`<option value="${esc(s.subject)}"${preferred===s.subject?' selected':''}>${esc(s.label)}</option>`).join('')}
          </select></label><div data-round-form></div></div>`;
        const picker=find('[data-round-subject]');
        picker.onchange=()=>void loadLevel(picker.value);
        await loadLevel(picker.value,message);
      } catch(error) {
        if (!active() || number!==view.request) return;
        if (error.status===403 || error.status===404) {root.replaceChildren();return;}
        show('首轮进度暂不可用，请刷新工作台后重试。');
      }
    }

    async function loadLevel(subjectKey,message='') {
      const number=++view.request;
      const outlet=find('[data-round-form]');
      outlet.replaceChildren();
      show('正在读取单科档位…');
      try {
        const state=await request('art-subject-level?'+new URLSearchParams({studentId,subjectKey}));
        if (!active() || number!==view.request || state.studentId!==studentId || state.subjectKey!==subjectKey) return;
        const evidence=(state.evidence || []).map(item=>'第 '+esc(item.week)+' 周 '+
          (item.status==='graded'?esc(item.points)+' / '+esc(item.total)+' 分':'待复核')).join('　');
        outlet.innerHTML=`<form class="art-level-form">
          <p>当前 · <strong>${esc(state.label)}</strong>${state.effectiveOn?'　'+esc(state.effectiveOn)+' 生效':''}</p>
          <label>能力档位 <select name="level" class="v2-select">
            ${Object.entries(labels).map(([k,v])=>`<option value="${k}"${k===state.level?' selected':''}>${v}</option>`).join('')}
          </select></label>
          <div data-policy></div>
          <label><input type="checkbox" name="locked"${state.locked?' checked':''}> 锁定档位，暂停自动晋级</label>
          <label><input type="checkbox" name="auto"${state.autoPromote?' checked':''}> 连续两次达标后自动晋级</label>
          <small>按当前筑基档连续两次正式首测计算。每次至少 5 题，得分率均达到 90%，未批完的试卷不参与晋级。</small>
          ${evidence?'<p>近期所学周测　'+evidence+'</p>':''}
          <label>调整依据（选填）<input name="reason" class="v2-input" maxlength="300" placeholder="例如，本周语境理解稳定"></label>
          <div class="teacher-actions">
            <button class="v2-btn v2-btn-primary" type="submit">保存本科设置</button>
            ${state.suggested?'<button class="v2-btn" name="suggest" type="submit">采用升档建议</button>':''}
          </div>
        </form>`;
        const form=outlet.querySelector('form');
        const {level,locked,auto,reason}=form.elements;
        const policy=()=>{
          const advanced=level.value==='advanced';
          auto.disabled=advanced || locked.checked;
          find('[data-policy]').textContent=advanced?
            '补充语境理解和易混辨析。日练和所学周测目标为中高档 60%、综合题 30%，周测达标线 90%。':
            '以核心考点和高频句为主。日练中高档目标 20%，所学周测 30%，综合题均为 10%，周测达标线 80%。';
        };
        level.onchange=policy;
        locked.onchange=policy;
        policy();show(message);
        form.onsubmit=async event=>{
          event.preventDefault();
          if (!active() || number!==view.request || view.writing) return;
          const suggest=event.submitter?.name==='suggest';
          const target=suggest?'advanced':level.value;
          const input={studentId,subjectKey,version:state.version,level:target,locked:locked.checked,
            autoPromote:target==='basic' && !locked.checked && auto.checked,
            reason:reason.value.trim() || (suggest?'采用连续两次所学周测升档建议':'教师设置')};
          view.writing=true;
          const picker=find('[data-round-subject]');
          picker.disabled=true;
          const buttons=[...form.querySelectorAll('button')];
          buttons.forEach(b=>b.disabled=true);
          show('正在保存本科设置…');
          try {
            await request('art-subject-level',input);
            if (!active() || number!==view.request) return;
            await refresh(subjectKey,'已保存'+labels[target]+'，已开始的答卷沿用原档位。');
          } catch(error) {
            if (!active() || number!==view.request) return;
            if (error.status===403) {root.replaceChildren();return;}
            if (error.status===409) await refresh(subjectKey,'档位已发生变化。页面已更新，请重新核对。');
            else show(error.message || '未能保存，请重试。');
          } finally {
            view.writing=false;
            picker.disabled=false;
            buttons.forEach(b=>b.disabled=false);
          }
        };
      } catch(error) {
        if (active() && number===view.request) {
          if (error.status===403) root.replaceChildren();
          else show('未能读取该科档位，请切换科目或刷新重试。');
        }
      }
    }
    return refresh();
  }
  window.ArtTeacherProgress={mount};
})();
