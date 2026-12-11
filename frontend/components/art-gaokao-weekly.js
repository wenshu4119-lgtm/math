(() => {
  'use strict';

  const components = window.MingshiV2Components;
  const mock = components.ArtMock;
  const { esc, button, authKey, subjectName, fmt, math, questionContent, solution, answerText,
    authenticateImages, selectOptions, formObject } = mock;
  const prefix = '/api/v1/art-gaokao-weekly/';
  const staffPrefix = '/api/v1/admin/art-gaokao-weekly/';
  const statusLabels = { not_started: '待开考', ready: '待开考', active: '作答中 · 草稿可续', in_progress: '作答中 · 草稿可续',
    submitted: '已交卷 · 待核分', awaiting_review: '已交卷 · 待核分', graded: '已出分', unavailable: '卷面待补足',
    locked: '尚未开放', expired: '交卷已截止' };
  const summaries = new Map();

  function request(path, { body, staff = false } = {}) {
    return mock.api().requestJson((staff ? staffPrefix : prefix) + path, {
      timeoutMs: 45000, ...(body === undefined ? {} : { method: 'POST', body }), upgradeOnLocked: false
    });
  }

  function readStatus(week, fresh = false) {
    const owner = authKey();
    const key = `${owner}/${week}`;
    const previous = summaries.get(key);
    if (!fresh && previous && Date.now() - previous.at < 20000) return previous.value;
    const value = request(`calendar?${new URLSearchParams({ week })}`).catch(error => {
      if (summaries.get(key)?.value === value) summaries.delete(key);
      throw error;
    });
    if (summaries.size >= 40) summaries.clear();
    summaries.set(key, { at: Date.now(), value });
    return value;
  }

  function open(opener, week, onChange, { prefetched = false } = {}) {
    const ui = mock.dialog('本周全科周考', opener);
    if (!ui) return;
    const owner = authKey();
    ui.body.innerHTML = '<div class="student-task-skeleton" role="status" aria-label="读取周考"><span></span><span></span></div>';
    void readStatus(week, !prefetched).then(data => {
      if (!ui.element.open || owner !== authKey()) return;
      ui.status();
      renderLobby(ui, data, opener, owner, onChange);
    }).catch(error => {
      if (ui.element.open) {
        ui.body.innerHTML = '';
        ui.status(error.message || '暂时无法读取周考任务。', true);
      }
    });
  }

  function reasonText(row) {
    return typeof row.reason === 'string' ? row.reason : row.reason?.message || '已学范围内的题量或题型暂未凑齐。';
  }

  function renderLobby(ui, data, opener, owner, onChange) {
    const { week, opensOn, closesOn, subjects = [] } = data;
    ui.body.innerHTML = `<div class="gaokao-week-banner"><span>第 ${esc(week)} 教学周</span>
      <strong>${fmt(data.completed ?? 0)} / ${fmt(data.total ?? 6)} 科已完成</strong>
      <p>${esc(opensOn)} 至 ${esc(closesOn)} 23:59 · 六科分开作答，进度自动保存</p></div>
      ${subjects.length ? `<ul class="gaokao-week-subjects">${subjects.map(row => {
        const state = statusLabels[row.status] || '待开考';
        const disabled = ['locked','expired'].includes(row.status) || row.status === 'unavailable' && !row.coverage;
        const action = row.status === 'graded' ? '查看成绩' : ['submitted','awaiting_review'].includes(row.status) ? '查看与核分' :
          ['active','in_progress'].includes(row.status) ? row.canSubmit === false ? '查看已存草稿' : '继续答题' :
            row.coverage ? '重新核对题量' : '开始答题';
        return `<li><div><h3>${esc(subjectName(row.subjectKey) || row.title)}</h3>
          <p>${fmt(row.totalPoints)} 分 · ${fmt(row.questionCount)} 题 · 建议 ${fmt(row.durationMinutes)} 分钟</p>
          ${row.subjectKey === 'en' ? '<p>英语只考笔试，卷面分折算为 150 分。</p>' : ''}
          ${row.reason ? `<p class="gaokao-week-shortage">${esc(reasonText(row))}</p>` : ''}
          ${row.coverage?.shortages?.length ? `<p>缺少 ${row.coverage.shortages.map(item =>
            `${esc(item.section)} ${fmt(item.required - item.available)} 题`).join('、')}</p>` : ''}</div>
          <div><span data-weekly-status="${esc(row.status)}">${esc(state)}</span>
          ${row.score != null ? `<strong>${fmt(row.score)} / ${fmt(row.totalPoints)}</strong>` : ''}
          ${disabled ? '' : button(action, `data-gaokao-subject="${esc(row.subjectKey)}"`, true)}</div></li>`;
      }).join('')}</ul>` : '<p>当前账号还没有完整的六科选科配置。</p>'}
      <p class="gaokao-week-note">试卷只从已学内容中抽取。题量不足的学科，待本周学习推进或薄弱题补足后再开放。</p>
      ${button('周考错题', 'data-gaokao-wrong')}
      ${components.ArtWeekly ? button('本周所学周测', 'data-gaokao-practice') : ''}`;
    ui.body.onclick = async event => {
      if (owner !== authKey()) return;
      if (event.target.closest('[data-gaokao-practice]')) {
        ui.element.close();
        return components.ArtWeekly.open(opener, week);
      }
      if (event.target.closest('[data-gaokao-wrong]')) {
        ui.element.close();
        return showWrongBook(opener);
      }
      const control = event.target.closest('[data-gaokao-subject]');
      const row = subjects.find(item => item.subjectKey === control?.dataset.gaokaoSubject);
      if (!row) return;
      if (!row.attemptId && !window.confirm(`开始第 ${week} 周${subjectName(row.subjectKey)}周考？可暂存后继续，交卷后才能查看解析。`)) return;
      let started;
      if (!row.attemptId) {
        control.disabled = true;
        ui.status(`正在按已学范围生成${subjectName(row.subjectKey)}试卷…`);
        try {
          started = await request('start', { body: { week, subjectKey: row.subjectKey } });
        } catch (error) {
          if (!ui.element.open || owner !== authKey()) return;
          if (error.code === 'weekly_scope_insufficient') {
            const { required, available, shortages } = error.data;
            Object.assign(row, { status: 'unavailable', coverage: { required, available, shortages },
              reason: `当前已学范围可用 ${fmt(available)} / ${fmt(required)} 题。` });
            renderLobby(ui, data, opener, owner, onChange);
          }
          ui.status(error.message || '暂时无法生成本周试卷。', true);
          return;
        } finally { control.disabled = false; }
        if (!ui.element.open || owner !== authKey()) return;
      }
      ui.element.close();
      mock.openWeeklyExam(opener, {
        week, subjectKey: row.subjectKey, attemptId: row.attemptId, closesOn,
        transport: {
          load: (id, body) => started || (id ? request(`attempt?${new URLSearchParams({ id })}`) : request('start', { body })),
          write: (id, action, body) => request(action, { body: { attemptId: id, ...body } })
        },
        onBack: () => open(opener, week, onChange),
        onClose() {
          summaries.delete(`${owner}/${week}`);
          onChange?.();
        }
      });
    };
  }

  function showWrongBook(opener) {
    const ui = mock.dialog('全科周考错题本', opener);
    if (!ui) return;
    const media = [];
    ui.dispose = () => media.splice(0).forEach(url => URL.revokeObjectURL(url));
    ui.status('正在读取已交卷错题…');
    void request('wrong-book').then(data => {
      if (!ui.element.open) return;
      ui.status();
      const questions = data.questions || [];
      ui.body.innerHTML = questions.length ? `<div class="art-mock-result-list">${questions.map(row => `<details class="art-mock-card">
        <summary>${esc(row.title || subjectName(row.subject))} · 第 ${esc(row.number)} 题 · ${fmt(row.score)} / ${fmt(row.points)} 分</summary>
        ${questionContent(row)}${solution(row)}</details>`).join('')}</div>` : '<p>暂无已交卷的全科周考错题。</p>';
      math(ui.body);
      return authenticateImages(ui.body, media).finally(() => { if (!ui.element.open) ui.dispose(); });
    }).catch(error => { if (ui.element.open) ui.status(error.message || '暂时无法读取错题。', true); });
  }

  function openReview(opener, { students = [], week }) {
    const ui = mock.dialog(`第 ${week} 周全科周考复核`, opener);
    if (!ui) return;
    const media = [];
    const clear = () => media.splice(0).forEach(url => URL.revokeObjectURL(url));
    ui.dispose = clear;
    if (!students.length) { ui.body.textContent = '当前班级暂无可复核学员。'; return; }
    const entries = students.map(student => [student.id, student.name]);
    let selectedStudent = entries[0][0];
    let sequence = 0;

    async function loadList() {
      const current = ++sequence;
      clear();
      ui.status('正在读取学员周考…');
      ui.body.innerHTML = `<div class="art-mock-row"><label>学员 <select class="v2-select" data-gaokao-review-student>
        ${selectOptions(entries, selectedStudent)}</select></label></div><div data-gaokao-review-list></div>`;
      ui.body.querySelector('select').onchange = event => { selectedStudent = event.target.value; void loadList(); };
      try {
        const { attempts = [] } = await request(`list?${new URLSearchParams({ studentId: selectedStudent, week })}`, { staff: true });
        if (!ui.element.open || current !== sequence) return;
        const reviewed = attempts.filter(row => ['submitted','awaiting_review','graded'].includes(row.status));
        ui.body.querySelector('[data-gaokao-review-list]').innerHTML = reviewed.length ? `<ul class="art-mock-list">${reviewed.map(row =>
          `<li><div><strong>${esc(subjectName(row.subjectKey) || row.title)}</strong><span>${esc(statusLabels[row.status])}</span></div>
          ${button('查看答卷', `data-gaokao-review-attempt="${esc(row.id || row.attemptId)}"`)}</li>`).join('')}</ul>` : '<p>这位学员本周还没有交卷。</p>';
        ui.body.querySelectorAll('[data-gaokao-review-attempt]').forEach(control => {
          control.onclick = () => void loadAttempt(control.dataset.gaokaoReviewAttempt);
        });
        ui.status();
      } catch (error) { if (ui.element.open && current === sequence) ui.status(error.message || '暂时无法读取周考。', true); }
    }

    async function loadAttempt(id) {
      const current = ++sequence;
      ui.status('正在读取答卷…');
      try {
        const { attempt, paper } = await request(`attempt?${new URLSearchParams({ id, studentId: selectedStudent })}`, { staff: true });
        if (!ui.element.open || current !== sequence) return;
        const scored = (paper.questions || []).filter(q => q.kind !== 'group');
        const pending = new Set(attempt.pendingQuestionIds || []);
        const manual = scored.filter(q => q.needsSelfScore || pending.has(q.id));
        ui.status();
        ui.body.innerHTML = `${button('返回学员周考列表', 'data-gaokao-review-back')}<h3>${esc(paper.title)}</h3>
          <p>当前成绩 ${fmt(attempt.score)} / ${fmt(attempt.totalPoints)} 分</p>
          <form class="art-mock-result-list">${manual.map(q => `<details class="art-mock-card" ${pending.has(q.id) ? 'open' : ''}>
            <summary>第 ${esc(mock.questionNo(q))} 题 · ${fmt(q.points)} 分</summary>${mock.sharedMaterial(paper, q)}${questionContent(q)}
            <p class="art-mock-text">学员作答 ${esc(answerText(attempt.answers?.[q.id]))}</p>
            ${/^data:image\/(?:webp|png|jpeg);base64,[\w+/]+=*$/i.test(attempt.handwriting?.[q.id] || '') ?
            `<img class="art-mock-result-ink" alt="学员手写答案" src="${esc(attempt.handwriting[q.id])}">` : ''}
            ${solution(q)}<label>复核得分 <input class="v2-input" type="number" min="0" max="${esc(q.points)}" step="any"
              name="${esc(q.id)}" value="${esc(attempt.scores?.[q.id] ?? '')}" required> / ${fmt(q.points)} 分</label></details>`).join('')}
            ${manual.length ? '<button class="v2-btn v2-btn-primary" type="submit">保存复核成绩</button>' : '<p>本卷无需人工核分。</p>'}</form>`;
        ui.body.querySelector('[data-gaokao-review-back]').onclick = () => void loadList();
        ui.body.querySelector('form').onsubmit = async event => {
          event.preventDefault();
          if (ui.saving) return;
          const scores = Object.fromEntries(Object.entries(formObject(event.target)).map(([key, value]) => [key, Number(value)]));
          ui.saving = true;
          try {
            await request('review', { staff: true, body: { studentId: selectedStudent, attemptId: id, scores } });
            if (ui.element.open) await loadAttempt(id);
          } catch (error) { if (ui.element.open) ui.status(error.message || '保存复核失败。', true); }
          finally { ui.saving = false; }
        };
        math(ui.body);
        await authenticateImages(ui.body, media);
      } catch (error) { if (ui.element.open && current === sequence) ui.status(error.message || '暂时无法查看答卷。', true); }
    }

    void loadList();
  }

  components.ArtGaokaoWeekly = { readStatus, open, openReview, showWrongBook };
})();
