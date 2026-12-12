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
