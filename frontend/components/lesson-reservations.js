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
      <p role="status" aria-live="polite" data-reservation-message></p>`;
    const form = host.querySelector('[data-appointment]');
    const unavailable = host.querySelector('[data-block]');
    const message = host.querySelector('[data-reservation-message]');
    const teacher = () => assigned.find(t => t.teacherId === form.elements.teacherId.value);
    const controls = () => host.querySelectorAll('button,input,select');
    const active = () => host.isConnected && host.closest('dialog')?.open && isCurrent();
    let busy = false;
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
      status.hidden = !error && !hint;
      status.textContent = error || hint;
      target.querySelector('button[type=submit]').disabled = busy || Boolean(error);
      return !error;
    }
    function preview() {
      showEnd();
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
    form.elements.teacherId.onchange = () => { form.elements.signature.value = teacher().teacherName; blocks(); preview(); };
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
        signature:form.elements.signature.value.trim(), id:current?.id, version:current?.version });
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
