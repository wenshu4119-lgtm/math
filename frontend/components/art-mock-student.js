(() => {
  'use strict';

  const mock = window.MingshiV2Components.ArtMock;
  const { title, subjects, defaultSubjects, kinds, esc, session, subjectKey, subjectName, fmt, request, button,
    choice, autoScore, options, questionNo, questionContent, answerText, solution, images, dialog, paperMeta, paperList,
    catalogFilters, formObject, math, authKey, artStudent, scoreable, sharedMaterial, authenticateImages } = mock;
  // Capture the entry before the workspace normalizes /student?view=resources.
  const incoming = new URLSearchParams(window.location?.search || '');
  let placementLink = incoming.has('cpExam') && incoming.has('cpRef') && incoming.has('cpSubject');
  async function enterPlacement(host, allowed) {
    const params = new URLSearchParams({subject:incoming.get('cpSubject'),paperId:incoming.get('cpExam'),ref:incoming.get('cpRef')});
    const opener = document.querySelector('[data-placement]') || host;
    if (!allowed) { window.alert('请使用已开通该科摸底卷的学员本人账号打开链接。'); return; }
    const ui = createExamSession(opener, '入学摸底卷', {purpose:'placement'});
    if (!ui) return;
    ui.status('正在核对试卷与学员…');
    try {
      const response = await fetch('/api/v1/cockpit/placement?' + params, {credentials:'same-origin',cache:'no-store'});
      if (!response.ok) throw Error('请使用学员本人账号，并确认该科目和试卷仍然开放。');
      const {data} = await response.json();
      // Check the existing exam entitlement without creating an attempt or starting the clock.
      await request('papers/' + encodeURIComponent(data.id));
      if (!ui.element.open || ui.owner!==authKey()) return;
      ui.status('');
      ui.body.innerHTML = `<section class="art-mock-card"><h3>${esc(data.title)}</h3>
        <p>${esc(subjectName(params.get('subject')))} · ${data.full} 分 · ${data.minutes} 分钟</p>
        <p>首次开卷后开始计时，关闭页面也会继续计时。已有作答将继续原进度。</p>
        ${button('进入摸底卷','data-start-placement',true)}</section>`;
      ui.body.querySelector('[data-start-placement]').onclick = e => {
        if (ui.owner!==authKey() || ui.loadingAttempt) return;
        if (!window.confirm('确认进入本次摸底卷？首次开卷后开始计时。')) return;
        e.currentTarget.disabled=true;
        void loadAttempt(ui,undefined,{paperId:data.id,purpose:'placement'},e.currentTarget);
      };
    } catch (e) { if (ui.element.open) ui.status(e.message || '摸底卷暂时不可用。',true); }
  }

  const studentMounts = new WeakMap();
  const recoverable = new Map();
  let studentOwner = '';
  const draftKey = (owner, id) => `art-mock/${owner}/${id}`;
  const mockTransport = {
    load: (id, body) => request(id ? `attempts/${encodeURIComponent(id)}` : 'attempts', { body }),
    write: (id, action, body) => request(`attempts/${encodeURIComponent(id)}/${action}`, { body })
  };

  function clearMedia(ui) {
    ui.mediaUrls?.forEach(url => URL.revokeObjectURL(url));
    ui.mediaUrls = null;
  }

  function loadMedia(ui) {
    clearMedia(ui);
    const urls = [];
    ui.mediaUrls = urls;
    void authenticateImages(ui.body, urls).catch(error => {
      if (ui.element.open && ui.mediaUrls === urls) ui.status(error.message || '附图暂时无法读取。', true);
    }).finally(() => {
      if (ui.mediaUrls !== urls) urls.forEach(url => URL.revokeObjectURL(url));
    });
  }

  function remember(ui) {
    const key = draftKey(ui.owner, ui.attempt.id);
    const value = { answers: ui.answers, handwriting: ui.handwriting, revision: ui.attempt.revision, updatedAt: Date.now() };
    recoverable.set(key, value);
    try { sessionStorage.setItem(key, JSON.stringify(value)); } catch (_) {}
  }

  function recover(owner, id) {
    const key = draftKey(owner, id);
    if (recoverable.has(key)) return recoverable.get(key);
    try { return JSON.parse(sessionStorage.getItem(key)); } catch (_) { return null; }
  }

  function forget(owner, id) {
    const key = draftKey(owner, id);
    recoverable.delete(key);
    try { sessionStorage.removeItem(key); } catch (_) {}
  }

  function mount(host, state, account, { entry = true } = {}) {
    if (!host) return;
    const allowed = artStudent(state, account);
    const owner = allowed ? authKey() : '';
    if (studentOwner !== owner) {
      mock.studentDialog?.element.close();
      recoverable.clear();
      studentOwner = owner;
    }
    if (placementLink && account?.role==='student' && account.studentId && !state?.scenePreview) {
      placementLink=false;
      void enterPlacement(host,allowed);
    }
    host.hidden = !allowed || !entry;
    if (!allowed || !entry) {
      host.replaceChildren();
      studentMounts.delete(host);
      return;
    }
    if (studentMounts.get(host) === owner) return;
    studentMounts.set(host, owner);
    host.innerHTML = `<section class="art-mock-entry" aria-labelledby="artMockWorkspaceTitle">
      <h2 id="artMockWorkspaceTitle">${title}</h2>
      ${button('进入考场', 'data-art-mock-enter', true)}</section>`;
    host.querySelector('[data-art-mock-enter]').onclick = event => openStudent(event.currentTarget);
  }

  function openStudent(opener, purpose = 'stage', initialPane = 'catalog') {
    const account = session();
    if (!artStudent(window.MingshiV2Store?.getState(), account)) return;
    const ui = createExamSession(opener, purpose === 'placement' ? '艺考全脱产摸底卷' : title, { purpose });
    if (!ui) return;
    ui.enrolled = new Set((account.enrolledSubjects?.length ? account.enrolledSubjects : account.allowedSubjectKeys || [])
      .map(subjectKey).filter(key => subjects[key]));
    void showHome(ui, initialPane);
  }

  function createExamSession(opener, heading, { purpose, transport = mockTransport, weekly = false, closesOn = '', onClose, onBack } = {}) {
    studentOwner = authKey();
    const ui = dialog(heading, opener);
    if (!ui) return null;
    mock.studentDialog = ui;
    Object.assign(ui, {
      purpose, transport, weekly, closesOn, onBack, owner: studentOwner, filters: { year: '', subject: '', region: '' },
      allSubjects: false, index: 0, version: 0
    });
    ui.dispose = () => {
      if (ui.attempt?.status === 'in_progress') {
        try { commitInk(ui); } catch (_) {}
        if (ui.dirty) void save(ui, true);
      }
      clearInterval(ui.clock);
      clearTimeout(ui.autosave);
      clearMedia(ui);
      ui.pad?.destroy();
      if (mock.studentDialog === ui) mock.studentDialog = null;
      if (authKey() === ui.owner) onClose?.();
    };
    return ui;
  }

  function openWeeklyExam(opener, { transport, attemptId, week, subjectKey: subject, closesOn, onClose, onBack }) {
    if (!artStudent(window.MingshiV2Store?.getState(), session())) return;
    const ui = createExamSession(opener, `第 ${week} 周 ${subjectName(subject)}周考`, { transport, weekly: true, closesOn, onClose, onBack });
    if (!ui) return;
    void loadAttempt(ui, attemptId, attemptId ? undefined : { week, subjectKey: subject }, opener);
  }

  function paneNav(pane) {
    const panes = [['catalog', '选卷'], ['history', '我的考试'], ['wrong', '真题错题本']];
    return `<nav class="art-mock-row" aria-label="考场导航">${panes.map(([id, label]) =>
      button(label, `data-mock-pane="${id}" aria-pressed="${pane === id}"`)).join('')}</nav>`;
  }

  async function showHome(ui, pane) {
    clearMedia(ui);
    const version = ++ui.version;
    ui.status('正在读取…');
    ui.body.innerHTML = paneNav(pane) + '<div data-mock-pane-body></div>';
    ui.body.querySelectorAll('[data-mock-pane]').forEach(control => {
      control.onclick = () => void showHome(ui, control.dataset.mockPane);
    });
    const body = ui.body.querySelector('[data-mock-pane-body]');
    const current = () => ui.element.open && ui.version === version;
    try {
      if (pane === 'catalog') {
        const params = new URLSearchParams(Object.entries(ui.filters).filter(([, value]) => value));
        const [catalog, schedule] = await Promise.all([request(`papers?${params}`), request('assignments')]);
        if (!current()) return;
        renderCatalog(ui, body, catalog.papers || [], schedule.assignments || [], catalog.subjects || Object.keys(subjects));
      } else if (pane === 'history') {
        const data = await request('attempts');
        if (!current()) return;
        renderHistory(ui, body, data.attempts || []);
      } else {
        const data = await request(`wrong-book?offset=${ui.wrongOffset || 0}`);
        if (!current()) return;
        renderWrongBook(ui, body, data.questions || [], data.nextOffset);
      }
      ui.status();
    } catch (error) {
      if (!current()) return;
      ui.status(error.message || '读取考场失败。', true);
      body.innerHTML = button('重试', 'data-mock-retry');
      body.querySelector('[data-mock-retry]').onclick = () => void showHome(ui, pane);
    }
  }

  function renderCatalog(ui, body, papers, assignments, available) {
    const accessible = new Set(available.map(subjectKey));
    const configured = ui.enrolled.size ? [...ui.enrolled] : ui.allSubjects ? [...accessible] : defaultSubjects;
    const allowed = new Set(configured.filter(key => accessible.has(key)));
    if (!allowed.size && !ui.enrolled.size) accessible.forEach(key => allowed.add(key));
    const filtered = papers.filter(paper => allowed.has(subjectKey(paper.subject)));
    const scope = [...allowed].map(subjectName).join('、');
    body.innerHTML = `${assignments.length ? `<h3>教师已布置</h3>
      <ul class="art-mock-list">${assignments.map(row => `<li><div><strong>${esc(row.title)}</strong>
        <span>${esc(row.scheduledDate)} · ${esc(subjectName(row.subject))} · ${esc(row.mode === 'offline' ? '线下考试' : '线上模考')}</span></div>
        ${row.attemptId ? button(row.status === 'graded' ? '查看成绩' : row.status === 'submitted' ? '继续自评' : '继续作答',
          `data-mock-assignment="${esc(row.id)}"`)
          : row.mode === 'offline' ? '' : button('进入已布置考试', `data-mock-assignment="${esc(row.id)}"`)}
      </li>`).join('')}</ul>` : ''}
      <div class="art-mock-row"><strong>${ui.enrolled.size ? '已选科目' : '当前范围'}</strong>
      <span>${esc(scope)}</span>${ui.enrolled.size || ![...accessible].some(key => !defaultSubjects.includes(key)) ? '' :
        button(ui.allSubjects ? '文化课六科' : '查看所有开放科目', 'data-mock-scope')}</div>
      ${catalogFilters(ui.filters, allowed)}${paperList(filtered, ui.purpose === 'placement' ? '开始模考定级' : '开始计时')}`;
    body.querySelector('[data-mock-filters]').onsubmit = event => {
      event.preventDefault();
      ui.filters = formObject(event.currentTarget);
      void showHome(ui, 'catalog');
    };
    const toggle = body.querySelector('[data-mock-scope]');
    if (toggle) toggle.onclick = () => {
      ui.allSubjects = !ui.allSubjects;
      ui.filters.subject = '';
      void showHome(ui, 'catalog');
    };
    body.onclick = event => {
      const control = event.target.closest('[data-mock-paper],[data-mock-assignment]');
      if (!control) return;
      const assigned = assignments.find(row => row.id === control.dataset.mockAssignment);
      const paper = filtered.find(row => row.id === control.dataset.mockPaper) || assigned;
      if (!paper || ui.loadingAttempt) return;
      if (assigned?.attemptId) {
        control.disabled = true;
        void loadAttempt(ui, assigned.attemptId, undefined, control);
        return;
      }
      const confirmStart = window.confirm(`开始《${paper.title}》？答题时间为 ${paper.durationMinutes} 分钟，关闭窗口也会继续计时。`);
      if (!confirmStart) return;
      control.disabled = true;
      void loadAttempt(ui, undefined, assigned ? { paperId: assigned.paperId, assignmentId: assigned.id, purpose: 'stage' }
        : { paperId: paper.id, purpose: ui.purpose }, control);
    };
  }

  function renderHistory(ui, body, attempts) {
    body.innerHTML = attempts.length ? `<ul class="art-mock-list">${attempts.map(attempt => `<li>
      <div><strong>${esc(attempt.title || '真题模考')}</strong><span>${esc(attempt.scheduledDate || String(attempt.startedAt || '').slice(0, 10))}
        · ${attempt.purpose === 'placement' ? '模考定级' : '阶段模考'} · ${attempt.status === 'graded'
          ? `${fmt(attempt.score)} / ${fmt(attempt.totalPoints)} 分` : attempt.status === 'submitted' ? '待完成自评' : '计时中'}</span></div>
      ${button(attempt.status === 'graded' ? '查看结果' : attempt.status === 'submitted' ? '继续自评' : '继续作答',
        `data-mock-attempt="${esc(attempt.id)}"`)}</li>`).join('')}</ul>` : '<p>暂无考试记录。</p>';
    body.onclick = event => {
      const control = event.target.closest('[data-mock-attempt]');
      if (!control || ui.loadingAttempt) return;
      control.disabled = true;
      void loadAttempt(ui, control.dataset.mockAttempt, undefined, control);
    };
  }

  function renderWrongBook(ui, body, questions, nextOffset) {
    if (!questions.length) {
      body.innerHTML = '<p>暂无真题错题。考试出分后，失分题会自动收录到这里。</p>';
      return;
    }
    body.innerHTML = `<div class="art-mock-result-list">${questions.map(row => {
      const q = row.question || row;
      return `<details class="art-mock-card"><summary>${esc(row.title || row.paperTitle || subjectName(row.subject) || '真题')}
        · 第 ${esc(questionNo(q))} 题${row.score == null ? '' : ` · ${fmt(row.score)} / ${fmt(q.points)} 分`}</summary>
        ${questionContent(q)}<details><summary>核对答案与解析</summary>${solution(q)}</details></details>`;
    }).join('')}</div><div class="art-mock-row">
      ${ui.wrongOffset ? button('上一页', 'data-mock-wrong-prev') : ''}
      ${nextOffset == null ? '' : button('下一页', 'data-mock-wrong-next')}</div>`;
    body.querySelector('[data-mock-wrong-prev]')?.addEventListener('click', () => {
      ui.wrongOffset = Math.max(0, ui.wrongOffset - 60);
      void showHome(ui, 'wrong');
    });
    body.querySelector('[data-mock-wrong-next]')?.addEventListener('click', () => {
      ui.wrongOffset = nextOffset;
      void showHome(ui, 'wrong');
    });
    math(body);
    loadMedia(ui);
  }

  async function loadAttempt(ui, id, body, control) {
    ui.loadingAttempt = true;
    ui.status('正在读取试卷…');
    try {
      const data = await ui.transport.load(id, body);
      if (!ui.element.open) return;
      receiveAttempt(ui, data);
    } catch (error) { ui.status(error.message || '暂时无法打开试卷。', true); }
    finally {
      ui.loadingAttempt = false;
      if (control) control.disabled = false;
    }
  }

  function receiveAttempt(ui, { attempt, paper }) {
    if (!attempt?.id || !paper?.questions?.length) throw new Error('试卷内容缺失，请联系教务。');
    if (ui.weekly && attempt.status === 'active') attempt = { ...attempt, status: 'in_progress' };
    ui.attempt = attempt;
    ui.paper = paper;
    ui.questions = scoreable(paper);
    ui.index = 0;
    ui.strokes = Object.create(null);
    ui.inkQuestions = new Set();
    ui.dirty = false;
    ui.saveError = false;
    if (attempt.status !== 'in_progress') {
      forget(ui.owner, attempt.id);
      renderResult(ui);
      if (attempt.status === 'graded') void refreshLights(ui, attempt.id);
      return;
    }
    const local = recover(ui.owner, attempt.id);
    const pending = local && local.revision === attempt.revision;
    ui.answers = { ...(pending ? local.answers : attempt.answers) };
    ui.handwriting = { ...(pending ? local.handwriting : attempt.handwriting) };
    ui.dirty = Boolean(pending);
    ui.deadline = Date.parse(attempt.deadlineAt || (ui.closesOn ? `${ui.closesOn}T23:59:59+08:00` : ''));
    if (!Number.isFinite(ui.deadline) && !ui.weekly) throw new Error('考试截止时间缺失，请重新打开。');
    renderExam(ui);
    if (ui.dirty) scheduleSave(ui);
    clearInterval(ui.clock);
    ui.clock = setInterval(() => tick(ui), ui.weekly ? 15000 : 500);
    tick(ui);
  }

  async function refreshLights(ui, id) {
    const api = mock.api();
    const store = window.MingshiV2Store;
    if (!api.fetchMyHelpAndDispatches || !store?.syncTeacherClassroomLights || ui.lightsRefreshed === id) return;
    try {
      const result = await api.fetchMyHelpAndDispatches(session()?.studentId);
      if (authKey() !== ui.owner || !Array.isArray(result.classroomLights)) return;
      ui.lightsRefreshed = id;
      store.syncTeacherClassroomLights(result.classroomLights);
    } catch (_) {}
  }

  function remaining(ui) {
    return Number.isFinite(ui.deadline) ? Math.max(0, Math.ceil((ui.deadline - Date.now()) / 1000)) : Infinity;
  }

  function tick(ui) {
    const seconds = remaining(ui);
    if (ui.weekly) {
      if (seconds) return;
      clearInterval(ui.clock);
      const fields = ui.body.querySelector('[data-mock-answers]');
      if (fields) fields.disabled = true;
      const submitter = ui.body.querySelector('[data-mock-submit]');
      if (submitter) submitter.disabled = true;
      ui.status('本周交卷时间已结束。', true);
      return;
    }
    const output = ui.body.querySelector('[data-mock-countdown]');
    if (output) {
      output.textContent = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
      output.toggleAttribute('data-urgent', seconds < 300);
    }
    if (!seconds) {
      clearInterval(ui.clock);
      void submit(ui, true);
    }
  }

  function filled(ui, q) {
    return Boolean(ui.answers[q.id]?.length || ui.handwriting[q.id]);
  }

  function renderExam(ui) {
    const { paper, index } = ui;
    const q = ui.questions[index];
    const selected = mock.values(ui.answers[q.id]);
    const expired = !remaining(ui);
    const activeOptions = options(q);
    ui.body.innerHTML = `<div class="art-mock-exam-head"><div><h3>${esc(paper.title)}</h3><p>${esc(paperMeta(paper))}</p></div>
      ${ui.weekly ? `<p>建议用时 ${fmt(paper.durationMinutes)} 分钟${ui.closesOn ? ` · ${esc(ui.closesOn)} 23:59 截止` : ''}</p>` :
        '<div><span>剩余时间</span> <output data-mock-countdown role="timer"></output></div>'}</div>
      <nav class="art-mock-matrix" aria-label="答题卡">${ui.questions.map((item, position) =>
        button(questionNo(item), `data-mock-jump="${position}" aria-label="第 ${esc(questionNo(item))} 题，${filled(ui, item) ? '已作答' : '未作答'}"
          aria-current="${position === index}" data-answered="${filled(ui, item)}"`)).join('')}</nav>
      <section class="art-mock-card" data-mock-question>
        <header><h3 tabindex="-1" data-mock-question-title>第 ${esc(questionNo(q))} 题</h3>
          <span>${esc([q.section, kinds[q.kind], `${fmt(q.points)} 分`].filter(Boolean).join(' · '))}</span></header>
        ${ui.weekly&&!expired?window.MingshiV2Components.ArtLearning?.flagButton('gaokao')||'':''}
        ${sharedMaterial(paper, q)}${questionContent(q, { showOptions: !choice(q) })}
        <fieldset data-mock-answers ${expired ? 'disabled' : ''}><legend>作答</legend>
          ${choice(q) ? (activeOptions.length ? activeOptions : ['A', 'B', 'C', 'D'].map(letter => [letter, ''])).map(([key, value]) =>
            `<label class="art-mock-choice"><input type="${q.kind === 'multiple' ? 'checkbox' : 'radio'}" name="mock-answer"
              value="${esc(key)}" ${selected.includes(key) ? 'checked' : ''}><strong>${esc(key)}.</strong>
              <span class="art-mock-text">${esc(value)}</span></label>`).join('') :
            `${q.kind === 'fill' ? '<p>有多处填空时，用分号分隔各处答案。</p>' : ''}
              <textarea class="v2-input art-mock-text-answer" rows="${q.kind === 'fill' ? '2' : '4'}" maxlength="8000"
              name="mock-answer" aria-label="第 ${esc(questionNo(q))} 题文字答案">${esc(ui.answers[q.id])}</textarea>`}
          ${q.kind === 'subjective' ? `<div class="art-mock-row">${button('打开手写板', 'data-mock-pen')}
            ${ui.handwriting[q.id] ? button('清除已存手写', 'data-mock-erase') : ''}</div><div data-mock-pen-area></div>` : ''}
        </fieldset></section>
      <footer class="art-mock-exam-actions">${button('上一题', `data-mock-jump="${index - 1}" ${index ? '' : 'disabled'}`)}
        ${button('下一题', `data-mock-jump="${index + 1}" ${index + 1 < ui.questions.length ? '' : 'disabled'}`)}
        ${button('交卷', 'data-mock-submit', true)}</footer>`;
    ui.status(ui.dirty ? '正在保存答题记录…' : `作答自动保存。关闭窗口后可从「${ui.weekly ? '本周全科周考' : '我的考试'}」继续。`);
    ui.body.onclick = async event => {
      const target = event.target.closest('button');
      if (!target || target.disabled || ui.submitting) return;
      if(ui.weekly&&target.hasAttribute('data-mistake-flag')){
        return window.MingshiV2Components.ArtLearning.mark(target,{course:'gaokao'},{attemptId:ui.attempt.id,items:ui.questions},index);
      }
      if (target.hasAttribute('data-mock-jump')) {
        try { commitInk(ui); }
        catch (error) { ui.status(error.message, true); return; }
        ui.pad?.destroy();
        ui.pad = null;
        ui.index = Number(target.dataset.mockJump);
        renderExam(ui);
        tick(ui);
        ui.body.querySelector('[data-mock-question-title]')?.focus();
      } else if (target.hasAttribute('data-mock-pen')) {
        openPen(ui, q, target);
      } else if (target.hasAttribute('data-mock-erase')) {
        if (!await window.MrxuDialogs.ask({
          title: '清除本题手写作答？', detail: '将删除当前题目已保存的全部笔画，其他题不受影响。清除后无法恢复。',
          accept: '清除手写', destructive: true
        }) || !target.isConnected || ui.submitting) return;
        ui.handwriting[q.id] = null;
        delete ui.strokes[q.id];
        ui.inkQuestions.delete(q.id);
        ui.pad?.destroy();
        ui.pad = null;
        scheduleSave(ui);
        renderExam(ui);
        tick(ui);
      } else if (target.hasAttribute('data-mock-submit')) void submit(ui);
    };
    ui.body.querySelector('[data-mock-answers]').oninput = event => {
      if (event.target.name !== 'mock-answer' || ui.submitting || !remaining(ui)) return;
      ui.answers[q.id] = q.kind === 'multiple'
        ? [...ui.body.querySelectorAll('[name="mock-answer"]:checked')].map(input => input.value) : event.target.value;
      updateMatrix(ui, q);
      scheduleSave(ui);
    };
    math(ui.body);
    loadMedia(ui);
  }

  function updateMatrix(ui, q) {
    const target = ui.body.querySelector(`.art-mock-matrix [data-mock-jump="${ui.index}"]`);
    if (!target) return;
    target.dataset.answered = String(filled(ui, q));
    target.setAttribute('aria-label', `第 ${questionNo(q)} 题，${filled(ui, q) ? '已作答' : '未作答'}`);
  }

  function openPen(ui, q, target) {
    const handwriting = window.MingshiHandwritingPad;
    if (!handwriting) { ui.status('手写板加载失败，可以继续输入文字答案。', true); return; }
    const area = ui.body.querySelector('[data-mock-pen-area]');
    target.disabled = true;
    const saved = ui.handwriting[q.id];
    area.innerHTML = `${saved && !ui.strokes[q.id] ? `<details class="art-mock-saved-ink"><summary>查看已保存的手写答案</summary>
      <img alt="已保存的手写答案"></details><p>在下方另写会替换已保存的笔迹。</p>` : ''}
      <div data-hw-wrap><canvas class="art-mock-ink" aria-label="手写作答"></canvas></div>
      <div class="art-mock-row">${button('撤销上一笔', 'data-mock-undo')}${button('保存笔迹', 'data-mock-commit-pen', true)}</div>`;
    if (saved && !ui.strokes[q.id] && safeInk(saved)) area.querySelector('img').src = saved;
    const canvas = area.querySelector('canvas');
    const onStroke = () => {
      ui.inkQuestions.add(q.id);
      ui.dirty = true;
      clearTimeout(ui.autosave);
      ui.autosave = setTimeout(() => void save(ui), 1200);
    };
    ui.pad = handwriting.mount(canvas, { onChange: onStroke });
    const onStrokeEnd = event => {
      if (['pen', 'mouse','touch'].includes(event.pointerType) && !ui.pad.isEmpty()) onStroke();
    };
    canvas.addEventListener('pointerup', onStrokeEnd);
    canvas.addEventListener('pointercancel', onStrokeEnd);
    if (ui.strokes[q.id]) ui.pad.setStrokes(ui.strokes[q.id]);
    area.querySelector('[data-mock-undo]').onclick = () => ui.pad.undo();
    area.querySelector('[data-mock-commit-pen]').onclick = () => void save(ui);
  }

  function safeInk(value) {
    return typeof value === 'string' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value);
  }

  function commitInk(ui) {
    const q = ui.questions[ui.index];
    if (!ui.pad || !ui.inkQuestions.has(q.id)) return;
    if (ui.pad.isEmpty()) {
      ui.handwriting[q.id] = null;
      delete ui.strokes[q.id];
    } else {
      const otherBytes = Object.entries(ui.handwriting).reduce((sum, [id, value]) => sum + (id === q.id ? 0 : value?.length || 0), 0);
      const limit = Math.min(340000, 1370000 - otherBytes);
      let ink;
      for (const maxWidth of [900, 640, 480, 320]) {
        ink = ui.pad.toDataURL({ mimeType: 'image/webp', quality: 0.7, maxWidth });
        if (safeInk(ink) && ink.length <= limit) break;
      }
      if (!safeInk(ink) || ink.length > limit) throw new Error('笔迹超出整卷保存容量，请撤销部分笔迹或改用文字输入。');
      ui.handwriting[q.id] = ink;
      ui.strokes[q.id] = ui.pad.getStrokes();
    }
    ui.inkQuestions.delete(q.id);
    updateMatrix(ui, q);
  }

  function scheduleSave(ui) {
    ui.dirty = true;
    remember(ui);
    clearTimeout(ui.autosave);
    ui.autosave = setTimeout(() => void save(ui), remaining(ui) <= 8 ? 0 : 850);
  }

  async function save(ui, closing = false) {
    if (!ui.dirty || ui.submitting || authKey() !== ui.owner) return;
    if (ui.saving) {
      await ui.saving.catch(() => {});
      if (ui.dirty && closing) await save(ui, true);
      return;
    }
    try { commitInk(ui); }
    catch (error) { if (!closing) ui.status(error.message, true); return; }
    ui.dirty = false;
    const savedId = ui.attempt.id;
    remember(ui);
    ui.saving = ui.transport.write(savedId, 'save', {
      answers: { ...ui.answers }, handwriting: { ...ui.handwriting }, revision: ui.attempt.revision
    });
    try {
      const { attempt } = await ui.saving;
      ui.attempt.revision = attempt.revision;
      if (!ui.dirty && !ui.submitting) {
        forget(ui.owner, savedId);
        if (!closing) ui.status('答题记录已保存。');
      } else if (ui.dirty) remember(ui);
      ui.saveError = false;
    } catch (error) {
      ui.dirty = true;
      ui.saveError = true;
      if (!closing && !ui.submitting) ui.status(`${error.message || '网络暂时中断'}。请重试保存或交卷。`, true);
    } finally {
      ui.saving = null;
    }
    if (ui.dirty && !ui.saveError && !ui.submitting) await save(ui, closing);
  }

  async function submit(ui, automatic = false) {
    if (!ui.attempt || ui.attempt.status !== 'in_progress' || ui.submitting) return;
    if (!automatic && !window.confirm('确认交卷？交卷后作答将锁定。')) return;
    try { commitInk(ui); }
    catch (error) { ui.status(error.message, true); return; }
    ui.submitting = true;
    ui.status(automatic ? '时间到，正在交卷…' : '正在交卷…');
    const fields = ui.body.querySelector('[data-mock-answers]');
    if (fields) fields.disabled = true;
    clearTimeout(ui.autosave);
    if (ui.saving) await ui.saving.catch(() => {});
    try {
      const data = await ui.transport.write(ui.attempt.id, 'submit', {
        answers: ui.answers, handwriting: ui.handwriting, revision: ui.attempt.revision
      });
      clearInterval(ui.clock);
      ui.pad?.destroy();
      ui.pad = null;
      if (ui.element.open) receiveAttempt(ui, data);
      else forget(ui.owner, ui.attempt.id);
    } catch (error) {
      if (fields) fields.disabled = !remaining(ui);
      if (ui.element.open) ui.status(`${error.message || '交卷失败'}。可点击交卷重试。`, true);
    } finally {
      ui.submitting = false;
    }
  }

  function renderResult(ui) {
    if(ui.weekly)window.MingshiV2Components.ArtLearning?.refresh();
    const { attempt, paper } = ui;
    const awaiting = attempt.status === 'submitted' && !attempt.selfAssessed;
    const written = ui.questions.filter(q => q.needsSelfScore === true || !autoScore(q));
    const pending = new Set(attempt.pendingQuestionIds || written.map(q => q.id));
    ui.status(attempt.selfAssessed ? '学生自评已保存，等待教师复核。自评不会更改正式成绩或灯色。' :
      awaiting ? '已交卷，请对照参考答案逐题自评。' : (attempt.gradeSource || '自动核验')+' · 成绩已出分。');
    ui.body.innerHTML = `<div class="art-mock-exam-head"><div><h3>${esc(paper.title)}</h3>
      <p>${esc(paperMeta(paper))}</p></div><div><strong>${attempt.score == null ? '待核对' : fmt(attempt.score)+' / '+fmt(attempt.totalPoints || paper.totalPoints)+' 分'}</strong>
      ${awaiting ? '<span>（当前已判分）</span>' : ''}</div></div>
      ${button(ui.weekly ? '返回全科周考' : '返回我的考试', 'data-mock-back')}
      <form class="art-mock-result-list" data-mock-result>${ui.questions.map(q => {
        const existing = attempt.scores?.[q.id];
        const score = typeof existing === 'number' ? existing : existing?.score;
        const manual = awaiting && pending.has(q.id);
        const ink = attempt.handwriting?.[q.id];
        return `<details class="art-mock-card" ${manual ? 'open' : ''}>
          <summary>第 ${esc(questionNo(q))} 题 · ${score == null ? '满分 ' + fmt(q.points) : fmt(score) + ' / ' + fmt(q.points)} 分</summary>
          ${sharedMaterial(paper, q)}${questionContent(q)}${attempt.answers?.[q.id]?.length ? `<p class="art-mock-text"><strong>作答</strong> ${esc(answerText(attempt.answers[q.id]))}</p>` : ''}
          ${safeInk(ink) ? `<img class="art-mock-result-ink" alt="第 ${esc(questionNo(q))} 题手写答案" data-mock-result-ink="${esc(q.id)}">` : ''}
          ${(attempt.gradingFeedback?.[q.id] || []).map(message => `<p class="art-mock-text">${esc(message)}</p>`).join('')}
          ${solution(q)}${manual ? `<label class="art-mock-row">实得分（0–${fmt(q.points)}） <input class="v2-input" type="number"
            name="${esc(q.id)}" min="0" max="${esc(q.points)}" step="any" required></label>` : ''}</details>`;
      }).join('')}
      ${awaiting ? `<div class="art-mock-row">${button('将空白作答填为 0 分', 'data-mock-fill-zero')}
        <button class="v2-btn v2-btn-primary" type="submit">提交自评并出分</button></div>` : renderNodes(attempt.nodes, ui.weekly)}</form>`;
    ui.body.querySelectorAll('[data-mock-result-ink]').forEach(img => { img.src = attempt.handwriting[img.dataset.mockResultInk]; });
    ui.body.querySelector('[data-mock-back]').onclick = () => {
      if (!ui.weekly) return void showHome(ui, 'history');
      ui.element.addEventListener('close', () => ui.onBack?.(), { once: true });
      ui.element.close();
    };
    const form = ui.body.querySelector('[data-mock-result]');
    form.querySelector('[data-mock-fill-zero]')?.addEventListener('click', () => {
      for (const input of form.querySelectorAll('input')) {
        if (input.value === '' && !attempt.answers?.[input.name]?.length && !attempt.handwriting?.[input.name]) input.value = 0;
      }
    });
    form.onsubmit = async event => {
      event.preventDefault();
      if (!awaiting || ui.submitting) return;
      ui.submitting = true;
      const control = form.querySelector('[type=submit]');
      control.disabled = true;
      ui.status('正在提交自评…');
      try {
        const scores = Object.fromEntries(Object.entries(formObject(form)).map(([id, value]) => [id, Number(value)]));
        const data = await ui.transport.write(attempt.id, 'self-score', { scores });
        if (ui.element.open) receiveAttempt(ui, data);
      } catch (error) { ui.status(error.message || '自评提交失败。', true); }
      finally {
        ui.submitting = false;
        control.disabled = false;
      }
    };
    math(ui.body);
    loadMedia(ui);
  }

  function renderNodes(nodes, weekly) {
    const entries = Array.isArray(nodes) ? nodes : Object.values(nodes || {});
    const labels = { green: '绿灯', yellow: '黄灯', red: '红灯' };
    return entries.length ? `<section class="art-mock-card"><h3>${weekly ? '周考消灯结果' : '大考消灯结果'}</h3><ul class="art-mock-list">
      ${entries.map(row => `<li><div><strong>${esc(row.title || row.nodeTitle || row.nodeId)}</strong>
        <span>${fmt(row.earned)} / ${fmt(row.max)} 分 · 得分率 ${fmt(row.accuracy)}%</span></div>
        <span class="art-mock-light" data-light="${esc(row.nextLight)}">${esc(labels[row.nextLight] || '已记录')}</span></li>`).join('')}
      </ul></section>` : '';
  }

  mock.mountStudent = mount;
  mock.openStudent = openStudent;
  mock.openWeeklyExam = openWeeklyExam;
})();
