(() => {
  'use strict';

  const mock = window.MingshiV2Components.ArtMock;
  const { esc, request, session, button: commonButton, catalogFilters, formObject, paperList, paperMeta, subjectName, questionNo,
    choice, questionContent, solution, images, dialog, math, options, fmt, authenticateImages, selectOptions, scoreable } = mock;
  const staff = (path, body) => request(path, { staff: true, body });
  const today = () => new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
  const assetTitle = '金考卷5年真题库';
  const isAdmin = () => session()?.role === 'admin';
  const canStaff = () => ['admin', 'teacher'].includes(session()?.role);
  const openUi = ui => ui.element ? ui.element.open : ui.body.isConnected;
  const encode = encodeURIComponent;
  const icons = {
    'data-mock-staff-pane': 'clipboard-list', 'data-mock-staff-retry': 'refresh-cw', 'data-mock-assigned': 'file-pen-line',
    'data-mock-print': 'printer', 'data-mock-paper-back': 'x', 'data-mock-assign': 'send', 'data-mock-edit-paper': 'pencil',
    'data-mock-edit-question': 'pencil', 'data-mock-edit-cancel': 'x', 'data-mock-assign-back': 'x',
    'data-mock-grading-back': 'x', 'data-mock-bulk-print': 'printer', 'data-mock-pick-all': 'check'
  };
  function button(text, attributes, emphasis) {
    const icon = icons[attributes.split('=')[0]];
    return commonButton(text, `data-staff-icon="${icon}" ${attributes}`, emphasis);
  }

  function openStaff(opener, initialPane = 'assignments') {
    if (!canStaff()) return;
    const ui = dialog('阶段模考 · 金考卷', opener);
    if (!ui) return;
    ui.element.classList.add('staff-dialog');
    ui.filters = {};
    ui.objectUrls = [];
    ui.dispose = () => ui.objectUrls.splice(0).forEach(url => URL.revokeObjectURL(url));
    void showStaffHome(ui, initialPane);
  }

  function mountAssets(host) {
    if (!host || !isAdmin()) return;
    host.innerHTML = `<section class="v2-card"><h2 class="v2-card-title">${assetTitle}</h2>
      <p role="status" data-mock-asset-status></p><div data-mock-asset-body></div></section>`;
    const ui = { body: host.querySelector('[data-mock-asset-body]'), filters: {}, objectUrls: [] };
    ui.status = (message = '', error = false) => {
      const node = host.querySelector('[data-mock-asset-status]');
      node.textContent = message;
      node.toggleAttribute('data-error', error);
    };
    void showStaffHome(ui, 'catalog');
  }

  async function showStaffHome(ui, pane) {
    ui.status();
    const version = (ui.version || 0) + 1;
    ui.version = version;
    ui.body.innerHTML = `${ui.element ? `<nav class="art-mock-row" aria-label="阶段模考管理">
      ${button('已布置考试', `data-mock-staff-pane="assignments" aria-pressed="${pane === 'assignments'}"`)}
      ${button('选卷并布置', `data-mock-staff-pane="catalog" aria-pressed="${pane === 'catalog'}"`)}</nav>` : ''}
      <div data-mock-staff-body>${window.MrxuStaffConsole?.skeleton('正在读取阶段模考') || '<p role="status">正在读取…</p>'}</div>`;
    ui.body.querySelectorAll('[data-mock-staff-pane]').forEach(control => {
      control.onclick = () => void showStaffHome(ui, control.dataset.mockStaffPane);
    });
    const host = ui.body.querySelector('[data-mock-staff-body]');
    try {
      if (pane === 'catalog') {
        const params = new URLSearchParams(Object.entries(ui.filters).filter(([, value]) => value));
        const result = await staff(`papers?${params}`);
        if (!openUi(ui) || ui.version !== version) return;
        renderStaffCatalog(ui, host, result.papers || []);
      } else {
        const result = await staff('assignments');
        if (!openUi(ui) || ui.version !== version) return;
        renderAssignments(ui, host, result.assignments || []);
      }
      ui.status();
    } catch (error) {
      if (!openUi(ui) || ui.version !== version) return;
      ui.status(error.message || '暂时无法读取真题库。', true);
      host.innerHTML = button('重试', 'data-mock-staff-retry');
      host.querySelector('[data-mock-staff-retry]').onclick = () => void showStaffHome(ui, pane);
    }
  }

  function renderStaffCatalog(ui, host, papers) {
    host.innerHTML = catalogFilters(ui.filters) + paperList(papers, ui.element ? '查看与布置' : '预览与修正');
    host.querySelector('[data-mock-filters]').onsubmit = event => {
      event.preventDefault();
      ui.filters = formObject(event.currentTarget);
      void showStaffHome(ui, 'catalog');
    };
    host.onclick = event => {
      const control = event.target.closest('[data-mock-paper]');
      if (!control) return;
      if (ui.element) {
        void loadPaper(ui, control.dataset.mockPaper);
      } else {
        const detail = dialog(assetTitle, control);
        if (!detail) return;
        detail.element.classList.add('staff-dialog');
        detail.asset = true;
        detail.objectUrls = [];
        detail.dispose = () => {
          detail.objectUrls.splice(0).forEach(url => URL.revokeObjectURL(url));
          if (detail.changed && openUi(ui)) void showStaffHome(ui, 'catalog');
        };
        void loadPaper(detail, control.dataset.mockPaper);
      }
    };
  }

  function renderAssignments(ui, host, assignments) {
    if (!assignments.length) {
      host.innerHTML = '<p>当前暂无已布置的真题模考。</p>';
      return;
    }
    host.innerHTML = `<ul class="art-mock-list">${assignments.map(row => `<li><div>
      <strong>${esc(row.title)}</strong><span>${esc(row.scheduledDate)} · ${esc(subjectName(row.subject))} ·
        ${row.mode === 'online' ? '线上考试' : '线下考试'} · 已出分 ${fmt(row.gradedCount || 0)} / ${fmt(row.studentCount || 0)} 人</span></div>
      ${button('打印与成绩录入', `data-mock-assigned="${esc(row.id)}"`)}</li>`).join('')}</ul>`;
    host.onclick = event => {
      const control = event.target.closest('[data-mock-assigned]');
      if (control) void loadAssignment(ui, control.dataset.mockAssigned);
    };
  }

  function statusImages(ui) {
    const urls = [];
    void authenticateImages(ui.body, urls).catch(error => {
      if (openUi(ui)) ui.status(error.message, true);
    }).finally(() => {
      if (openUi(ui)) ui.objectUrls.push(...urls);
      else urls.forEach(url => URL.revokeObjectURL(url));
    });
  }

  async function loadPaper(ui, id) {
    ui.status('正在读取试卷…');
    const version = (ui.version || 0) + 1;
    ui.version = version;
    try {
      const { paper } = await staff(`papers/${encode(id)}`);
      if (!openUi(ui) || ui.version !== version) return;
      if (!paper?.id) throw new Error('暂无可用试卷。');
      ui.paper = paper;
      ui.status();
      renderPaper(ui);
    } catch (error) {
      if (openUi(ui) && ui.version === version) ui.status(error.message || '试卷读取失败。', true);
    }
  }

  function printControls(dataAttr = '') {
    return `${button('打印 A4 学生考试卷', `data-mock-print="student" ${dataAttr}`)}
      ${button('打印教师答案解析卷', 'data-mock-print="teacher"')}`;
  }

  function bindPrint(ui, paper) {
    ui.body.querySelectorAll('[data-mock-print]').forEach(control => {
      control.onclick = () => void printPaper(ui, paper, control.dataset.mockPrint === 'teacher');
    });
  }

  function renderPaper(ui) {
    const { paper } = ui;
    const questions = paper.questions || [];
    ui.body.innerHTML = `<div class="art-mock-exam-head"><div><h3>${esc(paper.title)}</h3><p>${esc(paperMeta(paper))}</p></div>
      ${paper.published === false ? '<span class="art-mock-light" data-light="yellow">待核验或未开放</span>' : ''}</div>
      <div class="art-mock-row">
        ${!ui.asset ? button('返回选卷', 'data-mock-paper-back') : ''}
        ${paper.published !== false && !ui.asset ? button('布置阶段模考', 'data-mock-assign', true) : ''}
        ${questions.length || paper.studentPages?.length ? printControls() : ''}
        ${isAdmin() && ui.asset ? button('编辑试卷信息', 'data-mock-edit-paper') : ''}
      </div>
      ${paper.source?.file ? `<p>来源 ${esc(paper.source.file)}</p>` : ''}
      ${questions.length ? `<div class="art-mock-result-list">${questions.map(q => `<details class="art-mock-card">
        <summary>第 ${esc(questionNo(q))} 题 · ${esc(mock.kinds[q.kind] || '')} · ${fmt(q.points)} 分</summary>
        ${questionContent(q)}${solution(q)}
        ${q.nodeIds?.length ? `<p>考点 ID ${q.nodeIds.map(esc).join('、')}</p>` : ''}
        ${isAdmin() && ui.asset ? button('修正本题', `data-mock-edit-question="${esc(q.id)}"`) : ''}
        </details>`).join('')}</div>` : '<p>本卷尚无可预览的结构化题目。</p>'}
      ${paper.studentPages?.length ? `<details class="art-mock-card"><summary>原版试卷</summary>${images(paper.studentPages, '原版试卷第几页')}</details>` : ''}
      ${paper.answerPages?.length ? `<details class="art-mock-card"><summary>原版答案解析</summary>${images(paper.answerPages, '原版答案解析第几页')}</details>` : ''}`;
    ui.body.querySelector('[data-mock-paper-back]')?.addEventListener('click', () => void showStaffHome(ui, 'catalog'));
    ui.body.querySelector('[data-mock-assign]')?.addEventListener('click', event => void prepareAssignment(ui, event.currentTarget));
    ui.body.querySelector('[data-mock-edit-paper]')?.addEventListener('click', () => editPaper(ui));
    ui.body.querySelectorAll('[data-mock-edit-question]').forEach(control => {
      control.onclick = () => editQuestion(ui, questions.find(q => q.id === control.dataset.mockEditQuestion));
    });
    bindPrint(ui, paper);
    math(ui.body);
    statusImages(ui);
  }

  function editPaper(ui) {
    const { paper } = ui;
    ui.body.innerHTML = `<h3>编辑试卷信息</h3><form class="art-mock-editor" data-mock-edit>
      <label>试卷名称<input class="v2-input" name="title" required maxlength="120" value="${esc(paper.title)}"></label>
      <label>卷区<input class="v2-input" name="region" required maxlength="60" value="${esc(paper.region)}"></label>
      <label>年份<select class="v2-select" name="year">${selectOptions([2025, 2024, 2023, 2022, 2021].map(year => [year, year]), paper.year)}</select></label>
      <label>建议时长（分钟）<input class="v2-input" name="durationMinutes" type="number" min="1" max="360" required value="${esc(paper.durationMinutes)}"></label>
      <label>试卷总分<input class="v2-input" name="totalPoints" type="number" min="0" max="750" step="any" required value="${esc(paper.totalPoints)}"></label>
      <label class="art-mock-checkbox"><input type="checkbox" name="published" ${paper.published ? 'checked' : ''}>开放给艺考学员及教师</label>
      ${editorActions()}</form>`;
    bindEditor(ui, form => {
      const values = formObject(form);
      return { paper: { title: values.title, region: values.region, year: Number(values.year),
        durationMinutes: Number(values.durationMinutes), totalPoints: Number(values.totalPoints), published: form.elements.published.checked } };
    });
  }

  function editorActions() {
    return `<div class="art-mock-row"><button type="submit" class="v2-btn v2-btn-primary">保存修正</button>
      ${button('返回试卷', 'data-mock-edit-cancel')}</div>`;
  }

  function editQuestion(ui, q) {
    if (!q) return;
    ui.body.innerHTML = `<h3>修正第 ${esc(questionNo(q))} 题</h3><form class="art-mock-editor" data-mock-edit>
      <label>题干<textarea class="v2-input" rows="5" name="stem" required>${esc(q.stem)}</textarea></label>
      ${choice(q) ? `<fieldset><legend>选项</legend>${options(q).map(([key, value]) => `<label>${esc(key)}
        <textarea class="v2-input" rows="2" name="choice-${esc(key)}">${esc(value)}</textarea></label>`).join('')}</fieldset>` : ''}
      <label>参考答案${choice(q) ? '（多个选项用逗号隔开）' : ''}
        <textarea class="v2-input" rows="3" name="answer" ${q.kind === 'group' ? '' : 'required'}>${esc(Array.isArray(q.answer) ? q.answer.join(choice(q) ? ',' : '；') : mock.answerText(q.answer))}</textarea></label>
      <label>解析<textarea class="v2-input" rows="5" name="explanation">${esc(q.explanation)}</textarea></label>
      <label>考点 ID（每行一个）<textarea class="v2-input" rows="3" name="nodeIds">${esc((q.nodeIds || []).join('\n'))}</textarea></label>
      <label>小题满分<input class="v2-input" type="number" min="0" step="any" name="points" required value="${esc(q.points)}"></label>
      ${editorActions()}</form>`;
    bindEditor(ui, form => {
      const values = formObject(form);
      const selected = values.answer.split(/[,，、\s]+/).filter(Boolean);
      const answer = q.kind === 'multiple' ? selected : q.kind === 'single' ? selected[0] : (values.answer || null);
      return { questions: [{ id: q.id, stem: values.stem, explanation: values.explanation, answer,
        ...(choice(q) ? { choices: options(q).map(([key]) => ({ key, text: values['choice-' + key] })) } : {}),
        nodeIds: values.nodeIds.split(/[,，\s]+/).filter(Boolean), points: Number(values.points) }] };
    });
  }

  function bindEditor(ui, serialize) {
    const form = ui.body.querySelector('[data-mock-edit]');
    form.querySelector('[data-mock-edit-cancel]').onclick = () => renderPaper(ui);
    form.onsubmit = async event => {
      event.preventDefault();
      const submitter = form.querySelector('button[type="submit"]');
      submitter.disabled = true;
      ui.status('正在保存修正…');
      try {
        const data = await staff(`papers/${encode(ui.paper.id)}/edit`, { revision: ui.paper.revision, ...serialize(form) });
        if (!openUi(ui)) return;
        ui.changed = true;
        if (data.paper?.questions) {
          ui.paper = data.paper;
          renderPaper(ui);
          ui.status('已保存修正。');
        } else await loadPaper(ui, ui.paper.id);
      } catch (error) {
        if (openUi(ui)) ui.status(error.message || '修正保存失败。', true);
      } finally { submitter.disabled = false; }
    };
  }

  async function prepareAssignment(ui, opener) {
    opener.disabled = true;
    ui.status('正在读取符合选科的班级学员…');
    const { paper } = ui;
    try {
      const result = await staff(`roster?subject=${encode(paper.subject)}`);
      if (!openUi(ui) || !opener.isConnected) return;
      ui.status();
      const roster = result.students || [];
      const defaultChecked = roster.length <= 100;
      ui.body.innerHTML = `<h3>布置《${esc(paper.title)}》</h3>
        ${button('返回试卷', 'data-mock-assign-back')}
        <form class="art-mock-editor" data-mock-assignment-form>
        <div class="art-mock-row"><label>考试日期 <input class="v2-input" type="date" name="scheduledDate" value="${today()}" required></label>
          <label>考试方式 <select class="v2-select" name="mode">${selectOptions([['offline', '线下考试'], ['online', '线上计时']], 'offline')}</select></label></div>
        ${roster.length ? `<fieldset><legend>参考学员（${roster.length} 人）</legend>
          ${defaultChecked ? '<label class="art-mock-checkbox"><input type="checkbox" data-mock-roster-all checked>全选</label>' :
            '<p>每次可布置给 100 名学员，请勾选本场名单。</p>'}
          <div class="art-mock-roster">${roster.map(row => `<label class="art-mock-checkbox">
            <input type="checkbox" name="studentId" value="${esc(row.studentId)}" ${defaultChecked ? 'checked' : ''}>${esc(row.studentAlias || row.studentId)}</label>`).join('')}</div></fieldset>`
          : '<p>当前账号没有符合这科选科的学员。</p>'}
        <div class="art-mock-row"><button class="v2-btn v2-btn-primary" type="submit" ${defaultChecked && roster.length ? '' : 'disabled'}>布置考试</button></div></form>`;
      ui.body.querySelector('[data-mock-assign-back]').onclick = () => renderPaper(ui);
      const form = ui.body.querySelector('[data-mock-assignment-form]');
      const all = form.querySelector('[data-mock-roster-all]');
      const students = [...form.querySelectorAll('[name="studentId"]')];
      const submitter = form.querySelector('[type="submit"]');
      form.onchange = event => {
        if (all && event.target === all) students.forEach(input => { input.checked = all.checked; });
        const count = students.filter(input => input.checked).length;
        if (all) {
          all.checked = count === students.length;
          all.indeterminate = count > 0 && count < students.length;
        }
        submitter.disabled = !count || count > 100;
      };
      form.onsubmit = async event => {
        event.preventDefault();
        const values = new FormData(form);
        const studentIds = values.getAll('studentId');
        if (!studentIds.length) return;
        submitter.disabled = true;
        ui.status('正在布置考试…');
        try {
          const { assignment } = await staff('assignments', {
            paperId: paper.id, studentIds, scheduledDate: values.get('scheduledDate'), mode: values.get('mode')
          });
          if (openUi(ui)) {
            await loadAssignment(ui, assignment.id);
            if (openUi(ui) && ui.assignment?.id === assignment.id) ui.status('已布置考试。');
          }
        } catch (error) {
          if (openUi(ui)) ui.status(error.message || '布置考试失败。', true);
        } finally { submitter.disabled = false; }
      };
    } catch (error) { if (openUi(ui)) ui.status(error.message || '学员名单读取失败。', true); }
    finally { opener.disabled = false; }
  }

  async function loadAssignment(ui, id) {
    const version = (ui.version || 0) + 1;
    ui.version = version;
    ui.status('正在读取本场考试…');
    try {
      const result = await staff(`assignments/${encode(id)}`);
      const { paper } = result;
      if (!openUi(ui) || ui.version !== version) return;
      Object.assign(ui, { paper, assignment: result.assignment, roster: result.students || [] });
      ui.status();
      renderGrading(ui);
    } catch (error) {
      if (openUi(ui) && ui.version === version) ui.status(error.message || '考试记录读取失败。', true);
    }
  }

  function gradeRow(row, index, questions) {
    const id = `art-mock-grade-${index}`;
    if (row.status === 'graded' || row.mode === 'online') return `<div class="art-mock-card art-mock-graded">
      <strong>${esc(row.studentAlias || row.studentId)}</strong><span>${row.status === 'graded' ? `${fmt(row.score)} 分 · 已录入` : '线上作答中或待自评'}</span></div>`;
    const manual = q => q.kind === 'subjective' || (q.kind === 'fill' && q.grading?.manual === true);
    return `<details class="art-mock-card" data-mock-grade-row="${index}">
      <summary><strong>${esc(row.studentAlias || row.studentId)}</strong>
        <span data-mock-grade-score>${fmt(questions.reduce((total, q) => total + Number(q.points || 0), 0))} 分</span></summary>
      <label class="art-mock-checkbox"><input type="checkbox" name="${id}-include" data-mock-include>本次提交该学员</label>
      ${questions.some(q => !manual(q)) ? `<fieldset><legend>点选答错的客观题号</legend>
        <div class="art-mock-grade-matrix">${questions.filter(q => !manual(q)).map(q => `<label class="art-mock-checkbox">
          <input type="checkbox" data-mock-wrong value="${esc(q.id)}">第 ${esc(questionNo(q))} 题</label>`).join('')}</div></fieldset>` : ''}
      ${questions.some(manual) ? `<fieldset><legend>主观题与人工核对题扣分</legend>
        <div class="art-mock-grade-matrix">${questions.filter(manual).map(q => `<label>第 ${esc(questionNo(q))} 题
          <input class="v2-input" type="number" min="0" max="${esc(q.points)}" step="any" inputmode="decimal"
            data-mock-deduction="${esc(q.id)}" placeholder="0"></label>`).join('')}</div></fieldset>` : ''}
      </details>`;
  }

  function readGrade(element, roster) {
    return {
      studentId: roster[Number(element.dataset.mockGradeRow)].studentId,
      wrongIds: [...element.querySelectorAll('[data-mock-wrong]:checked')].map(input => input.value),
      deductions: Object.fromEntries([...element.querySelectorAll('[data-mock-deduction]')].filter(input => Number(input.value) > 0)
        .map(input => [input.dataset.mockDeduction, Number(input.value)]))
    };
  }

  function renderGrading(ui) {
    const { assignment, paper, roster } = ui;
    const questions = scoreable(paper);
    const canGrade = assignment.mode !== 'online' && assignment.scheduledDate <= today();
    const points = new Map(questions.map(q => [q.id, Number(q.points || 0)]));
    const max = Array.from(points.values()).reduce((sum, value) => sum + value, 0);
    ui.body.innerHTML = `<div class="art-mock-exam-head"><div><h3>${esc(assignment.title)}</h3>
      <p>${esc(assignment.scheduledDate)} · ${esc(paperMeta(paper))}</p></div>${button('返回已布置考试', 'data-mock-grading-back')}</div>
      <div class="art-mock-row">${printControls()} ${roster.length ? button(`批量打印具名学生卷（${roster.length} 份）`, 'data-mock-bulk-print') : ''}</div>
      <h3>全班成绩极速回填</h3>
      ${assignment.mode === 'online' ? '<p>本场为线上考试，学员交卷后自动判分或按标准答案自评。</p>'
        : canGrade ? '<p>每人默认满分。展开学员，点选失分客观题，填写主观题和人工核对题扣分，再核对并提交。</p>'
        : '<p>考试日期当天可开始回填成绩。</p>'}
      <form class="art-mock-result-list" data-mock-grading>
        ${!canGrade ? `<ul class="art-mock-list">${roster.map(row => `<li><strong>${esc(row.studentAlias || row.studentId)}</strong>
          <span>${row.status === 'graded' ? fmt(row.score) + ' 分' : '待出分'}</span></li>`).join('')}</ul>`
          : roster.map((row, index) => gradeRow(row, index, questions)).join('')}
        ${canGrade && roster.some(row => row.status !== 'graded' && row.mode !== 'online') ? `<div class="art-mock-row">
          ${button('选中所有待录学员', 'data-mock-pick-all')}
          <button class="v2-btn v2-btn-primary" type="submit" disabled>提交已选成绩</button></div>` : ''}
      </form>`;
    ui.body.querySelector('[data-mock-grading-back]').onclick = () => void showStaffHome(ui, 'assignments');
    ui.body.querySelector('[data-mock-bulk-print]')?.addEventListener('click',
      () => void printPaper(ui, paper, false, roster.map(row => row.studentAlias || row.studentId)));
    bindPrint(ui, paper);
    const form = ui.body.querySelector('[data-mock-grading]');
    const submitter = form.querySelector('[type="submit"]');
    if (!submitter) return;
    const canSave = () => { submitter.disabled = !form.querySelector('[data-mock-include]:checked'); };
    form.oninput = event => {
      const row = event.target.closest('[data-mock-grade-row]');
      if (!row) return;
      if (event.target.hasAttribute('data-mock-wrong') || event.target.hasAttribute('data-mock-deduction')) {
        row.querySelector('[data-mock-include]').checked = true;
        const info = readGrade(row, roster);
        const lost = info.wrongIds.reduce((sum, id) => sum + points.get(id), 0) + Object.values(info.deductions).reduce((sum, value) => sum + value, 0);
        row.querySelector('[data-mock-grade-score]').textContent = fmt(max - lost) + ' 分';
      }
      canSave();
    };
    form.querySelector('[data-mock-pick-all]').onclick = () => {
      form.querySelectorAll('[data-mock-include]').forEach(input => { input.checked = true; });
      canSave();
    };
    form.onsubmit = async event => {
      event.preventDefault();
      const selected = [...form.querySelectorAll('[data-mock-grade-row]')].filter(row => row.querySelector('[data-mock-include]').checked);
      const students = selected.map(row => readGrade(row, roster));
      if (!students.length || !window.confirm(`提交这 ${students.length} 位学员的成绩并同步消灯？`)) return;
      submitter.disabled = true;
      ui.status('正在批量提交成绩…');
      try {
        await staff(`assignments/${encode(assignment.id)}/grade`, { students });
        if (!openUi(ui)) return;
        await loadAssignment(ui, assignment.id);
        if (openUi(ui) && !ui.body.querySelector('[data-mock-include]:checked')) ui.status(`已提交 ${students.length} 位学员的成绩。`);
      } catch (error) {
        if (openUi(ui)) ui.status(error.message || '成绩提交失败。', true);
      } finally { if (submitter.isConnected) canSave(); }
    };
  }

  function questionPrint(paper, teacher) {
    const answers = new Set();
    const media = new Set();
    let priorSection = '';
    return (paper.questions || []).map(q => {
      const section = q.section && q.section !== priorSection ? `<h2>${esc(q.section)}</h2>` : '';
      priorSection = q.section;
      return `${section}<article><h3>第 ${esc(questionNo(q))} 题（${fmt(q.points)} 分）</h3>${questionContent(q, { repeats: media })}
        ${teacher ? solution(q, answers) : q.kind === 'group' ? '' :
          `<div class="art-mock-answer-space${q.kind === 'subjective' ? ' art-mock-answer-long' : ''}">作答</div>`}</article>`;
    }).join('');
  }

  async function printPaper(ui, paper, teacher, names = ['']) {
    const popup = window.open('', '_blank');
    if (!popup) { ui.status('请允许本站打开打印弹窗。', true); return; }
    const displayTitle = `${paper.title} · ${teacher ? '教师答案解析卷' : '学生考试卷'}`;
    popup.document.body.textContent = '正在生成 A4 打印稿…';
    const urls = [];
    popup.addEventListener('pagehide', () => urls.forEach(url => URL.revokeObjectURL(url)), { once: true });
    try {
      const katex = document.querySelector('link[href*="katex.min.css"]')?.href;
      const paperPages = teacher ? paper.answerPages : paper.studentPages;
      const useOriginal = paperPages?.length && (paper.revision === 1 || !paper.questions?.length);
      const content = useOriginal
        ? `<div class="art-mock-source-pages">${images(paperPages, teacher ? '答案解析原页' : '试卷原页')}</div>`
        : questionPrint(paper, teacher);
      if (!content.trim()) throw new Error('该试卷缺少可打印的内容。');
      popup.document.open();
      popup.document.write(`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
        <base href="${esc(location.origin)}/"><title>${esc(displayTitle)}</title>
        ${katex ? `<link rel="stylesheet" href="${esc(katex)}" crossorigin="anonymous" referrerpolicy="no-referrer">` : ''}
        <style>
          @page { size: A4; margin: 13mm; }
          body { font: 10.5pt/1.55 "Microsoft YaHei", "Noto Sans CJK SC", sans-serif; color: #000; margin: 7mm auto; max-width: 184mm; padding: 0 4mm; }
          h1 { font-size: 17pt; } h2 { font-size: 12pt; } h3 { font-size: 10.5pt; } h1,h2,h3 { break-after: avoid; margin: 4mm 0 1.5mm; }
          article { border-bottom: 1px dotted #777; margin-block-end: 2.5mm; padding-block-end: 2.5mm; }
          .exam-copy + .exam-copy { break-before: page; }
          .art-mock-options { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); list-style: none; padding: 0; gap: 2mm 4mm; }
          .art-mock-text { white-space: pre-wrap; overflow-wrap: anywhere; }
          .art-mock-figure { break-inside: avoid; margin: 2mm 0; }
          .art-mock-figure img { display: block; max-width: 100%; max-height: 240mm; width: auto; height: auto; margin: auto; }
          .art-mock-source-pages .art-mock-figure + .art-mock-figure { break-before: page; }
          .art-mock-source-pages .art-mock-figure:first-child img { max-height: 230mm; }
          .art-mock-solution { border-inline-start: 1px solid #888; padding-inline-start: 3mm; }
          .art-mock-answer-space { display: block; min-height: 7mm; margin: 2mm 0; border-bottom: 1px solid #666; break-inside: avoid; }
          .art-mock-answer-long { min-height: 25mm; }
          @media print { body { padding: 0; margin: 0; } .print-controls { display: none; } }
        </style></head><body><div class="print-controls"><button type="button" id="print" disabled>打印 / 保存 PDF</button>
        <p role="status" id="print-status">正在加载附图与公式…</p></div>
        ${names.map(name => `<section class="exam-copy"><h1>${esc(displayTitle)}</h1>
          <p>${esc(paperMeta(paper))}</p>${teacher ? '' : `<p>姓名 ${name ? esc(name) : '________________'}　考号 ________________</p>`}
          ${content}</section>`).join('')}</body></html>`);
      popup.document.close();
      math(popup.document.body);
      const styles = popup.document.querySelector('link[rel="stylesheet"]');
      const styleReady = !styles || styles.sheet ? Promise.resolve() : new Promise(resolve => {
        styles.addEventListener('load', resolve, { once: true });
        styles.addEventListener('error', resolve, { once: true });
      });
      await Promise.race([styleReady, new Promise(resolve => setTimeout(resolve, 5000))]);
      await authenticateImages(popup.document, urls);
      await Promise.all([...popup.document.images].map(image => image.decode()));
      await popup.document.fonts?.ready;
      if (popup.closed) return;
      const control = popup.document.getElementById('print');
      control.onclick = () => popup.print();
      control.disabled = false;
      popup.document.getElementById('print-status').remove();
      popup.focus();
      popup.print();
    } catch (error) {
      if (!popup.closed) popup.document.body.textContent = error.message || '无法生成打印稿。';
    }
  }

  mock.openStaff = openStaff;
  mock.mountAssets = mountAssets;
})();
